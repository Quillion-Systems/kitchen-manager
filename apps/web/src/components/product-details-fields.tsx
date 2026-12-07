import {
  NUTRITION_FIELDS,
  NUTRITION_UNITS_QUERY,
  type NutritionUnit,
  type ProductForm,
  TAGS_QUERY,
  type TagRow,
} from "@kitchen-manager/powersync"
import { useQuery } from "@powersync/react"
import { useId } from "react"
import { TagInput } from "#/components/tags"

const inputClass =
  "w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 outline-none focus:border-sky-500"
const labelClass = "flex flex-col gap-1 text-xs text-neutral-400"

// Tags, the non-food toggle, default shelf life, and nutrition facts, shared by the add form and the edit
// dialog. Nutrition is hidden for non-food items. With `productId` (editing),
// amounts can also be per 1 of a unit the product has a conversion for.
export function ProductDetailsFields({
  form,
  onChange,
  productId,
  nutritionOpen = false,
}: {
  form: ProductForm
  onChange: (form: ProductForm) => void
  productId?: string
  nutritionOpen?: boolean
}) {
  const id = useId()
  const { data: allTags } = useQuery<TagRow>(TAGS_QUERY)
  const { data: units } = useQuery<NutritionUnit>(NUTRITION_UNITS_QUERY, [productId ?? ""])
  const basisValue = form.basis === "unit" ? `unit:${form.basisUnitId}` : (form.basis ?? "")
  const basisUnit = units.find((u) => u.id === form.basisUnitId)
  const servingUnit =
    form.basis === "unit" ? basisUnit?.name : form.basis === null ? null : form.basis
  const setAmount = (column: keyof ProductForm["amounts"], value: string) =>
    onChange({ ...form, amounts: { ...form.amounts, [column]: value } })

  return (
    <div className="space-y-3">
      <TagInput
        value={form.tags}
        onChange={(tags) => onChange({ ...form, tags })}
        suggestions={allTags.map((t) => t.name)}
      />
      <label className="flex w-fit items-center gap-2 text-sm text-neutral-300">
        <input
          type="checkbox"
          checked={form.isNonFood}
          onChange={(e) => onChange({ ...form, isNonFood: e.target.checked })}
          className="size-4 accent-sky-500"
        />
        Non-food item
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label htmlFor={`${id}-shelf`} className={labelClass}>
          Lasts (days, optional)
          <input
            id={`${id}-shelf`}
            inputMode="numeric"
            value={form.shelfLifeDays}
            onChange={(e) => onChange({ ...form, shelfLifeDays: e.target.value })}
            placeholder="e.g. 21"
            className={inputClass}
          />
        </label>
        <label htmlFor={`${id}-opened-shelf`} className={labelClass}>
          Lasts once opened (days)
          <input
            id={`${id}-opened-shelf`}
            inputMode="numeric"
            value={form.openedShelfLifeDays}
            onChange={(e) => onChange({ ...form, openedShelfLifeDays: e.target.value })}
            placeholder="e.g. 7"
            className={inputClass}
          />
        </label>
      </div>

      {form.isNonFood ? null : (
        <details open={nutritionOpen} className="rounded-lg border border-neutral-800 px-4 py-3">
          <summary className="cursor-pointer text-sm text-neutral-300">
            Nutrition facts (optional)
          </summary>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <label htmlFor={`${id}-basis`} className={labelClass}>
              Amounts are per
              <select
                id={`${id}-basis`}
                value={basisValue}
                onChange={(e) => {
                  const value = e.target.value
                  onChange(
                    value.startsWith("unit:")
                      ? { ...form, basis: "unit", basisUnitId: value.slice(5) }
                      : { ...form, basis: value as "g" | "ml", basisUnitId: null },
                  )
                }}
                className={inputClass}
              >
                {form.basis === null ? (
                  <option value="" disabled>
                    Choose…
                  </option>
                ) : null}
                <option value="g">100 g</option>
                <option value="ml">100 ml</option>
                {units.map((u) => (
                  <option key={u.id} value={`unit:${u.id}`}>
                    1 {u.name}
                  </option>
                ))}
              </select>
            </label>
            <label htmlFor={`${id}-serving`} className={labelClass}>
              Serving size{servingUnit ? ` (${servingUnit})` : ""}
              <input
                id={`${id}-serving`}
                inputMode="decimal"
                value={form.amounts.serving_size}
                onChange={(e) => setAmount("serving_size", e.target.value)}
                className={inputClass}
              />
            </label>
            {NUTRITION_FIELDS.map(({ column, label, unit }) => (
              <label key={column} htmlFor={`${id}-${column}`} className={labelClass}>
                {label} ({unit})
                <input
                  id={`${id}-${column}`}
                  inputMode="decimal"
                  value={form.amounts[column]}
                  onChange={(e) => setAmount(column, e.target.value)}
                  className={inputClass}
                />
              </label>
            ))}
          </div>
        </details>
      )}
    </div>
  )
}
