import {
  deleteRecipe,
  emptyIngredient,
  emptyStep,
  fromSectionRows,
  type IngredientForm,
  moveItem,
  PRODUCTS_QUERY,
  type ProductRow,
  RECIPE_LIMITS,
  RECIPE_TAGS_QUERY,
  type RecipeForm,
  type SectionRow,
  sameRecipeForm,
  saveRecipe,
  type TagRow,
  toSectionRows,
  UNITS_QUERY,
  type UnitOption,
} from "@kitchen-manager/powersync"
import { usePowerSync, useQuery as usePowerSyncQuery } from "@powersync/react"
import { useBlocker, useNavigate } from "@tanstack/react-router"
import { type FormEvent, type ReactNode, useId, useRef, useState } from "react"
import { TagInput } from "./tags"

// The add / edit recipe page body: details, what it makes, tags, ingredients
// and steps (each with heading rows for sections and up/down reordering).
// Saves the whole form to the local database in one go (see saveRecipe).

const inputClass =
  "w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 outline-none focus:border-sky-500"
const labelClass = "flex flex-col gap-1 text-xs text-neutral-400"
const smallButton = "text-xs text-neutral-500 transition hover:text-sky-400 disabled:opacity-30"

// A product's own unit ("jar"), for the unit pickers.
export type NamedUnit = { id: string; name: string; product_id: string }
export const NAMED_UNITS_ALL_QUERY =
  "SELECT id, name, product_id FROM unit WHERE product_id IS NOT NULL ORDER BY lower(name)"

// Rows in an editable list carry a key that survives reordering.
type Keyed<T> = { key: number; row: T }
let nextKey = 0
const keyed = <T,>(row: T): Keyed<T> => ({ key: nextKey++, row })

type IngredientLine = IngredientForm & { otherUnit?: boolean }

export function RecipeEditor({
  recipeId,
  initial,
  isNew,
}: {
  recipeId: string
  initial: RecipeForm
  isNew: boolean
}) {
  const db = usePowerSync()
  const navigate = useNavigate()
  const [form, setForm] = useState(initial)
  const [ingredients, setIngredients] = useState(() =>
    toSectionRows<IngredientLine>(
      initial.ingredients.length ? initial.ingredients : [emptyIngredient()],
    ).map(keyed),
  )
  const [steps, setSteps] = useState(() =>
    toSectionRows(initial.steps.length ? initial.steps : [emptyStep()]).map(keyed),
  )
  const [error, setError] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const { data: products } = usePowerSyncQuery<ProductRow>(PRODUCTS_QUERY)
  const { data: units } = usePowerSyncQuery<UnitOption>(UNITS_QUERY)
  const { data: namedUnits } = usePowerSyncQuery<NamedUnit>(NAMED_UNITS_ALL_QUERY)
  const { data: allTags } = usePowerSyncQuery<TagRow>(RECIPE_TAGS_QUERY)

  // The form as it would be saved, to compare with what was loaded.
  const current = (): RecipeForm => ({
    ...form,
    ingredients: fromSectionRows(ingredients.map((k) => k.row)).map(
      ({ otherUnit: _, ...line }) => line,
    ),
    steps: fromSectionRows(steps.map((k) => k.row)),
  })
  const leaving = useRef(false)
  const dirty = () => !leaving.current && !sameRecipeForm(current(), initial)

  useBlocker({
    shouldBlockFn: () => dirty() && !window.confirm("Discard changes?"),
    enableBeforeUnload: dirty,
  })

  const set = (changes: Partial<RecipeForm>) => {
    setForm({ ...form, ...changes })
    setError(null)
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    const problem = await saveRecipe(db, current(), { id: recipeId, isNew })
    setError(problem)
    if (problem) return
    leaving.current = true
    navigate({ to: "/recipes/$recipeId", params: { recipeId } })
  }

  async function remove() {
    await deleteRecipe(db, recipeId)
    leaving.current = true
    navigate({ to: "/recipes" })
  }

  const unitsFor = (productId: string | null) =>
    namedUnits.filter((u) => productId && u.product_id === productId)

  return (
    <form onSubmit={save} className="space-y-8">
      <section className="space-y-3">
        <label className={labelClass}>
          Title
          <input
            value={form.title}
            maxLength={RECIPE_LIMITS.title}
            onChange={(e) => set({ title: e.target.value })}
            className={inputClass}
          />
        </label>
        <label className={labelClass}>
          Description
          <textarea
            value={form.description}
            maxLength={RECIPE_LIMITS.description}
            onChange={(e) => set({ description: e.target.value })}
            rows={2}
            className={inputClass}
          />
        </label>
        <div className="grid grid-cols-3 gap-3">
          <label className={labelClass}>
            Servings
            <input
              inputMode="numeric"
              value={form.servings}
              onChange={(e) => set({ servings: e.target.value })}
              placeholder={form.yieldsProductId ? "Optional" : ""}
              className={inputClass}
            />
          </label>
          <label className={labelClass}>
            Prep (minutes)
            <input
              inputMode="numeric"
              value={form.prepMinutes}
              onChange={(e) => set({ prepMinutes: e.target.value })}
              className={inputClass}
            />
          </label>
          <label className={labelClass}>
            Cook (minutes)
            <input
              inputMode="numeric"
              value={form.cookMinutes}
              onChange={(e) => set({ cookMinutes: e.target.value })}
              className={inputClass}
            />
          </label>
        </div>
        <TagInput
          value={form.tags}
          onChange={(tags) => set({ tags })}
          suggestions={allTags.map((t) => t.name)}
          placeholder="e.g. Dinner, Vegan"
        />
      </section>

      <Makes
        form={form}
        set={set}
        products={products}
        units={units}
        productUnits={unitsFor(form.yieldsProductId)}
      />

      <ListEditor
        title="Ingredients"
        rows={ingredients}
        onChange={(rows) => {
          setIngredients(rows)
          setError(null)
        }}
        newLine={emptyIngredient}
        renderLine={(line, update, n) => (
          <IngredientFields
            line={line}
            n={n}
            update={update}
            products={products}
            units={units}
            productUnits={unitsFor(line.productId)}
          />
        )}
        lineLabel={(line) => line.name || "ingredient"}
      />

      <ListEditor
        title="Steps"
        rows={steps}
        onChange={(rows) => {
          setSteps(rows)
          setError(null)
        }}
        newLine={emptyStep}
        renderLine={(step, update, n) => (
          <label className={labelClass}>
            Step {n}
            <textarea
              value={step.text}
              maxLength={RECIPE_LIMITS.stepText}
              onChange={(e) => update({ text: e.target.value })}
              rows={2}
              className={inputClass}
            />
          </label>
        )}
        lineLabel={(_, n) => `step ${n}`}
      />

      <section className="space-y-3">
        <label className={labelClass}>
          Notes
          <textarea
            value={form.notes}
            maxLength={RECIPE_LIMITS.notes}
            onChange={(e) => set({ notes: e.target.value })}
            rows={2}
            className={inputClass}
          />
        </label>
        <label className={labelClass}>
          Image link
          <input
            type="url"
            value={form.imageUrl}
            onChange={(e) => set({ imageUrl: e.target.value })}
            placeholder="https://…"
            className={inputClass}
          />
        </label>
        <label className={labelClass}>
          Source link
          <input
            type="url"
            value={form.sourceUrl}
            onChange={(e) => set({ sourceUrl: e.target.value })}
            placeholder="Where the recipe came from"
            className={inputClass}
          />
        </label>
      </section>

      {error ? (
        <p role="alert" className="text-sm text-red-400">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            type="submit"
            className="rounded-lg bg-sky-500 px-4 py-2 font-medium text-neutral-950 transition hover:bg-sky-400"
          >
            {isNew ? "Add recipe" : "Save"}
          </button>
          <button
            type="button"
            onClick={() =>
              isNew
                ? navigate({ to: "/recipes" })
                : navigate({ to: "/recipes/$recipeId", params: { recipeId } })
            }
            className="rounded-lg border border-neutral-700 px-4 py-2 text-sm text-neutral-300 hover:border-neutral-500"
          >
            Cancel
          </button>
        </div>
        {isNew ? null : confirmDelete ? (
          <span className="flex items-center gap-3 text-sm">
            <span className="text-neutral-300">Delete this recipe? This can't be undone.</span>
            <button type="button" onClick={remove} className="text-red-400 hover:text-red-300">
              Delete
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="text-neutral-500 hover:text-neutral-300"
            >
              Cancel
            </button>
          </span>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="text-sm text-neutral-500 hover:text-red-400"
          >
            Delete recipe
          </button>
        )}
      </div>
    </form>
  )
}

// "This recipe makes a product": which one, and optionally how much.
function Makes({
  form,
  set,
  products,
  units,
  productUnits,
}: {
  form: RecipeForm
  set: (changes: Partial<RecipeForm>) => void
  products: ProductRow[]
  units: UnitOption[]
  productUnits: NamedUnit[]
}) {
  const id = useId()
  const on = form.yieldsProductId !== null
  return (
    <section className="space-y-3">
      <label className="flex items-center gap-2 text-sm text-neutral-300">
        <input
          type="checkbox"
          checked={on}
          onChange={(e) =>
            set(
              e.target.checked
                ? { yieldsProductId: products[0]?.id ?? "" }
                : { yieldsProductId: null, yieldAmount: "", yieldUnitId: null },
            )
          }
          className="accent-sky-500"
        />
        This recipe makes a product
      </label>
      {on ? (
        products.length === 0 ? (
          <p className="text-sm text-neutral-500">
            Add the product on the Products page first, then pick it here.
          </p>
        ) : (
          <div className="grid grid-cols-[2fr_1fr_1fr] gap-3">
            <div className={labelClass}>
              <label htmlFor={`${id}-product`}>Product</label>
              <select
                id={`${id}-product`}
                value={form.yieldsProductId ?? ""}
                onChange={(e) => set({ yieldsProductId: e.target.value, yieldUnitId: null })}
                className={inputClass}
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <label className={labelClass}>
              Amount
              <input
                inputMode="decimal"
                value={form.yieldAmount}
                onChange={(e) => set({ yieldAmount: e.target.value })}
                placeholder="Optional"
                className={inputClass}
              />
            </label>
            <div className={labelClass}>
              <label htmlFor={`${id}-unit`}>Unit</label>
              <UnitSelect
                id={`${id}-unit`}
                value={form.yieldUnitId}
                onChange={(yieldUnitId) => set({ yieldUnitId })}
                units={units}
                productUnits={productUnits}
              />
            </div>
          </div>
        )
      ) : null}
    </section>
  )
}

const OTHER = "__other"

export function UnitSelect({
  id,
  value,
  onChange,
  units,
  productUnits,
  other,
  onOther,
}: {
  id: string
  value: string | null
  onChange: (unitId: string | null) => void
  units: UnitOption[]
  productUnits: NamedUnit[]
  // When set, offers "Other…" for a typed unit.
  other?: boolean
  onOther?: () => void
}) {
  return (
    <select
      id={id}
      value={other ? OTHER : (value ?? "")}
      onChange={(e) => {
        if (e.target.value === OTHER) onOther?.()
        else onChange(e.target.value || null)
      }}
      className={inputClass}
    >
      <option value="">None</option>
      {productUnits.length ? (
        <optgroup label="This product's units">
          {productUnits.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </optgroup>
      ) : null}
      <optgroup label="Standard units">
        {units.map((u) => (
          <option key={u.id} value={u.id}>
            {u.abbreviation}
          </option>
        ))}
      </optgroup>
      {onOther ? <option value={OTHER}>Other…</option> : null}
    </select>
  )
}

function IngredientFields({
  line,
  n,
  update,
  products,
  units,
  productUnits,
}: {
  line: IngredientLine
  n: number
  update: (changes: Partial<IngredientLine>) => void
  products: ProductRow[]
  units: UnitOption[]
  productUnits: NamedUnit[]
}) {
  const id = useId()
  const otherUnit = line.otherUnit || Boolean(line.unitText)
  // Typing a product's name links the product; anything else is a plain name.
  function setName(text: string) {
    const match = products.find((p) => p.name.toLowerCase() === text.trim().toLowerCase())
    const productId = match?.id ?? null
    const keepUnit =
      !line.unitId ||
      !productUnits.some((u) => u.id === line.unitId) ||
      productId === line.productId
    update({ name: text, productId, unitId: keepUnit ? line.unitId : null })
  }
  return (
    <div className="grid grid-cols-[2fr_1fr_1fr] gap-2">
      <div className={labelClass}>
        <label htmlFor={`${id}-name`}>Ingredient {n}</label>
        <input
          id={`${id}-name`}
          list={`${id}-products`}
          value={line.name}
          maxLength={RECIPE_LIMITS.ingredientName}
          onChange={(e) => setName(e.target.value)}
          placeholder="A product, or e.g. Water"
          className={inputClass}
        />
        <datalist id={`${id}-products`}>
          {products.map((p) => (
            <option key={p.id} value={p.name} />
          ))}
        </datalist>
        <span className="text-neutral-500">
          {line.productId ? "Tracked in your products" : line.name.trim() ? "Not tracked" : " "}
        </span>
      </div>
      <label className={labelClass}>
        Amount
        <input
          inputMode="decimal"
          value={line.amount}
          onChange={(e) => update({ amount: e.target.value })}
          placeholder="e.g. 1/2"
          className={inputClass}
        />
      </label>
      <div className={labelClass}>
        <label htmlFor={`${id}-unit`}>Unit</label>
        <UnitSelect
          id={`${id}-unit`}
          value={line.unitId}
          onChange={(unitId) => update({ unitId, unitText: "", otherUnit: false })}
          units={units}
          productUnits={productUnits}
          other={otherUnit}
          onOther={() => update({ unitId: null, otherUnit: true })}
        />
        {otherUnit ? (
          <input
            aria-label={`Ingredient ${n}'s unit`}
            value={line.unitText}
            maxLength={RECIPE_LIMITS.unitText}
            onChange={(e) => update({ unitText: e.target.value })}
            placeholder="e.g. pinch"
            className={inputClass}
          />
        ) : null}
      </div>
      <label className={`${labelClass} col-span-3`}>
        Note
        <input
          value={line.note}
          maxLength={RECIPE_LIMITS.ingredientNote}
          onChange={(e) => update({ note: e.target.value })}
          placeholder="e.g. finely chopped"
          className={inputClass}
        />
      </label>
    </div>
  )
}

// An ordered list of lines and section headings, with up/down, remove, and
// "Add" buttons for both.
function ListEditor<L extends { section: string }>({
  title,
  rows,
  onChange,
  newLine,
  renderLine,
  lineLabel,
}: {
  title: string
  rows: Keyed<SectionRow<L>>[]
  onChange: (rows: Keyed<SectionRow<L>>[]) => void
  newLine: () => L
  renderLine: (line: L, update: (changes: Partial<L>) => void, n: number) => ReactNode
  lineLabel: (line: L, n: number) => string
}) {
  const replace = (index: number, row: SectionRow<L>) =>
    onChange(rows.map((k, i) => (i === index ? { ...k, row } : k)))
  let n = 0
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      <ol className="space-y-3">
        {rows.map((k, index) => {
          const what =
            k.row.type === "heading"
              ? `heading ${k.row.text || ""}`.trim()
              : lineLabel(k.row.line, n + 1)
          const lineNumber = k.row.type === "line" ? ++n : n
          return (
            <li
              key={k.key}
              className={`flex gap-3 rounded-lg border px-3 py-3 ${
                k.row.type === "heading"
                  ? "border-neutral-700 bg-neutral-900"
                  : "border-neutral-800 bg-neutral-900/50"
              }`}
            >
              <div className="min-w-0 flex-1">
                {k.row.type === "heading" ? (
                  <label className={labelClass}>
                    Heading
                    <input
                      value={k.row.text}
                      maxLength={RECIPE_LIMITS.section}
                      onChange={(e) => replace(index, { type: "heading", text: e.target.value })}
                      placeholder="e.g. For the sauce"
                      className={`${inputClass} font-semibold`}
                    />
                  </label>
                ) : (
                  renderLine(
                    k.row.line,
                    (changes) =>
                      k.row.type === "line" &&
                      replace(index, { type: "line", line: { ...k.row.line, ...changes } }),
                    lineNumber,
                  )
                )}
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() => onChange(moveItem(rows, index, -1))}
                  aria-label={`Move ${what} up`}
                  className={smallButton}
                >
                  ↑
                </button>
                <button
                  type="button"
                  disabled={index === rows.length - 1}
                  onClick={() => onChange(moveItem(rows, index, 1))}
                  aria-label={`Move ${what} down`}
                  className={smallButton}
                >
                  ↓
                </button>
                <button
                  type="button"
                  onClick={() => onChange(rows.filter((_, i) => i !== index))}
                  aria-label={`Remove ${what}`}
                  className="text-xs text-neutral-600 transition hover:text-red-400"
                >
                  ✕
                </button>
              </div>
            </li>
          )
        })}
      </ol>
      <div className="flex gap-4">
        <button
          type="button"
          onClick={() => onChange([...rows, keyed({ type: "line", line: newLine() })])}
          className="text-sm text-sky-400 hover:text-sky-300"
        >
          + Add {title === "Steps" ? "step" : "ingredient"}
        </button>
        <button
          type="button"
          onClick={() => onChange([...rows, keyed({ type: "heading", text: "" })])}
          className="text-sm text-sky-400 hover:text-sky-300"
        >
          + Add heading
        </button>
      </div>
    </section>
  )
}
