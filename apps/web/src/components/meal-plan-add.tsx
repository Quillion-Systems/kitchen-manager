import {
  emptyPlanEntryForm,
  MEAL_PLAN_LIMITS,
  type MealSlotRow,
  type PlanEntryForm,
  planEntryProblem,
} from "@kitchen-manager/powersync"
import { motion } from "motion/react"
import { type FormEvent, useId, useState } from "react"
import { Button } from "./button"
import { Chip } from "./chip"
import { Field } from "./field"
import { ENTRY_ICONS } from "./meal-plan-entry"
import { ENTER } from "./motion"
import { QuantityField } from "./quantity-field"
import { Match, SearchBar } from "./search-bar"
import { SegmentedControl } from "./segmented-control"
import { Select, type SelectOption } from "./select"

// Puts something on the meal plan: a recipe, a product or a note, then its
// details. Made to sit in a Sheet.

export type MealPlanChoices = {
  recipes: ReadonlyArray<{ id: string; title: string; servings: number | null }>
  products: ReadonlyArray<{ id: string; name: string }>
  // The units a product can be planned in.
  unitsFor: (productId: string) => SelectOption[]
}

export type MealPlanAddProps = MealPlanChoices & {
  slots: MealSlotRow[]
  // Where it goes; null is Other, or the whole day in a household with no slots.
  slot: MealSlotRow | null
  // Offers the choice of meal, for adding to a day rather than to one meal.
  askSlot?: boolean
  // Saves it. Resolve with a problem to show, or nothing when it's saved.
  onAdd: (slot: MealSlotRow | null, form: PlanEntryForm) => AddResult | Promise<AddResult>
}

// biome-ignore lint/suspicious/noConfusingVoidType: lets a plain callback that returns nothing be passed.
export type AddResult = string | null | void

const KINDS: { value: PlanEntryForm["kind"]; label: string }[] = [
  { value: "recipe", label: "Recipe" },
  { value: "product", label: "Product" },
  { value: "note", label: "Note" },
]
const NO_UNIT = ""

export function MealPlanAdd({
  recipes,
  products,
  unitsFor,
  slots,
  slot: initialSlot,
  askSlot = false,
  onAdd,
}: MealPlanAddProps) {
  const unitId = useId()
  const [slot, setSlot] = useState(initialSlot)
  const [form, setForm] = useState(() => emptyPlanEntryForm())
  const [search, setSearch] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const set = (changes: Partial<PlanEntryForm>) => {
    setForm({ ...form, ...changes })
    setError(null)
  }
  const start = (kind: PlanEntryForm["kind"], text = "") => {
    setForm({ ...emptyPlanEntryForm(kind), text })
    setSearch("")
    setError(null)
  }

  const { kind } = form
  const options =
    kind === "recipe"
      ? recipes.map((r) => ({ id: r.id, name: r.title, servings: r.servings }))
      : products.map((p) => ({ id: p.id, name: p.name, servings: null }))
  const pickedId = kind === "recipe" ? form.recipeId : form.productId
  const picked = kind === "note" ? null : options.find((option) => option.id === pickedId)
  const query = search.trim()
  const matches = options.filter((o) => o.name.toLowerCase().includes(query.toLowerCase()))
  const servings = Number(form.servings) || 1
  const Icon = ENTRY_ICONS[kind]

  async function submit(event: FormEvent) {
    event.preventDefault()
    const problem = planEntryProblem(form)
    if (problem) return setError(problem)
    setSaving(true)
    try {
      setError((await onAdd(slot, form)) ?? null)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex min-h-0 flex-col gap-4">
      {askSlot && slots.length ? (
        <fieldset className="m-0 border-0 p-0">
          <legend className="mb-2 text-sm font-medium text-foreground">Meal</legend>
          <div className="flex flex-wrap gap-2">
            {[...slots, null].map((s) => (
              <Chip
                key={s?.id ?? "other"}
                selected={slot?.id === s?.id}
                onToggle={() => setSlot(s)}
                className="px-4"
              >
                {s?.name ?? "Other"}
              </Chip>
            ))}
          </div>
        </fieldset>
      ) : null}

      <SegmentedControl value={kind} options={KINDS} onValueChange={(next) => start(next)} />

      {kind === "note" || picked ? (
        <motion.form
          key={kind}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={ENTER}
          onSubmit={submit}
          className="flex flex-col gap-4"
        >
          {picked ? (
            <div className="flex items-center gap-3 rounded-2xl bg-soft py-2 pr-2 pl-4">
              <Icon aria-hidden="true" className="size-5 shrink-0 text-primary" />
              <span className="min-w-0 flex-1 text-base font-bold [overflow-wrap:anywhere] text-foreground">
                {picked.name}
              </span>
              <Button variant="ghost" size="sm" className="h-11" onClick={() => start(kind)}>
                Change
              </Button>
            </div>
          ) : null}

          {kind === "recipe" ? (
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium text-foreground">Servings</span>
              <QuantityField
                label="Servings"
                value={servings}
                min={1}
                max={MEAL_PLAN_LIMITS.servings}
                // Only whole ones.
                onChange={(n) => set({ servings: String(Math.round(n)) })}
                format={(n) => `${n} ${n === 1 ? "serving" : "servings"}`}
                unit={(n) => (n === 1 ? "serving" : "servings")}
              />
            </div>
          ) : kind === "product" ? (
            <div className="grid grid-cols-2 items-start gap-3">
              <Field
                label="Amount (optional)"
                inputMode="decimal"
                autoComplete="off"
                value={form.amount}
                error={error}
                onChange={(event) => set({ amount: event.target.value })}
              />
              <div className="flex flex-col gap-2">
                <label htmlFor={unitId} className="text-sm font-medium text-foreground">
                  Unit
                </label>
                <Select
                  id={unitId}
                  title="Unit"
                  value={form.unitId ?? NO_UNIT}
                  onValueChange={(id) => set({ unitId: id === NO_UNIT ? null : id })}
                  options={[
                    { value: NO_UNIT, label: "No unit" },
                    ...(form.productId ? unitsFor(form.productId) : []),
                  ]}
                />
              </div>
            </div>
          ) : (
            <Field
              label="Note"
              autoComplete="off"
              maxLength={MEAL_PLAN_LIMITS.name}
              value={form.text}
              error={error}
              hint="For example, Leftovers or Eating out"
              onChange={(event) => set({ text: event.target.value })}
            />
          )}
          {error && kind === "recipe" ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
          <Button type="submit" loading={saving} disabled={kind === "note" && !form.text.trim()}>
            Add to {slot?.name ?? (slots.length ? "Other" : "the day")}
          </Button>
        </motion.form>
      ) : (
        <motion.div
          key={`find-${kind}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={ENTER}
          className="flex min-h-0 flex-col gap-2"
        >
          <SearchBar
            value={search}
            onValueChange={setSearch}
            placeholder={`Search your ${kind}s`}
          />
          {/* A set height, so the sheet doesn't jump about while typing. */}
          <ul
            data-scroll
            className="-mx-1 flex h-60 touch-pan-y flex-col overflow-y-auto overscroll-contain"
          >
            {matches.map((option) => (
              <li key={option.id}>
                <button
                  type="button"
                  onClick={() =>
                    set(
                      kind === "recipe"
                        ? { recipeId: option.id, servings: String(option.servings ?? 1) }
                        : { productId: option.id },
                    )
                  }
                  className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 py-1.5 text-left outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-accent focus-visible:ring-inset"
                >
                  <span className="min-w-0 flex-1 text-base font-medium text-foreground">
                    <Match text={option.name} query={query} />
                  </span>
                  {option.servings ? (
                    <span className="shrink-0 text-sm text-muted-foreground">
                      Serves {option.servings}
                    </span>
                  ) : null}
                </button>
              </li>
            ))}
            {matches.length ? null : (
              <li className="flex flex-col items-start gap-2 px-3 py-4 text-sm text-muted-foreground">
                {query ? `No ${kind}s match “${query}”.` : `You have no ${kind}s yet.`}
                <Button
                  variant="soft"
                  size="sm"
                  className="h-11"
                  onClick={() => start("note", query)}
                >
                  {query ? "Add it as a note" : "Add a note instead"}
                </Button>
              </li>
            )}
          </ul>
        </motion.div>
      )}
    </div>
  )
}
