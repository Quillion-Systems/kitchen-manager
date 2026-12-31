import { Plus, X } from "lucide-react"
import { type ReactNode, useEffect, useId, useRef } from "react"
import { Accordion } from "./accordion"
import { Button } from "./button"
import { Checkbox } from "./checkbox"
import { Field } from "./field"
import { IconButton } from "./icon-button"
import { Input } from "./input"
import type { NutritionBasis, ProductNutrition } from "./product-facts"
import { SegmentedControl } from "./segmented-control"
import { Select } from "./select"
import { TagSelect } from "./tag-select"

// Everything about one product in one form: name, brand and tags on top, then
// how it's measured, how long it lasts and its nutrition, folded away.
// Presentational: the caller keeps the draft and saves it.

export type UnitRow = { id: string; name: string; amount: string; unit: string }
type NutrientKey = Exclude<keyof ProductNutrition, "basis" | "unitName" | "servingSize">

export type ProductDraft = {
  name: string
  brand: string
  tags: string[]
  isNonFood: boolean
  units: UnitRow[]
  shelfLifeDays: string
  openedShelfLifeDays: string
  basis: NutritionBasis
  unitName?: string
  servingSize: string
  nutrients: Record<NutrientKey, string>
}
export type ProductFormSection = "units" | "life" | "nutrition"

export type ProductFormProps = {
  value: ProductDraft
  onChange: (value: ProductDraft) => void
  // Tags to offer, along with its own.
  tagOptions: ReadonlyArray<string>
  open: ProductFormSection | null
  onOpenChange: (section: ProductFormSection | null) => void
  errors?: { name?: ReactNode; units?: ReactNode }
}

const NUTRIENTS: [NutrientKey, string, string][] = [
  ["caloriesKcal", "Calories", "kcal"],
  ["proteinG", "Protein", "g"],
  ["carbsG", "Carbs", "g"],
  ["sugarG", "Sugar", "g"],
  ["fiberG", "Fiber", "g"],
  ["fatG", "Fat", "g"],
  ["saturatedFatG", "Saturated fat", "g"],
  ["sodiumMg", "Sodium", "mg"],
]
const STANDARD = ["g", "kg", "ml", "L", "oz", "cups"]
const text = (n?: number | null) => (n == null ? "" : String(n))
const number = (s: string) => (s.trim() ? Number(s.replace(",", ".")) : null)
const digits = (s: string) => s.replace(/[^\d.,]/g, "")

export const nutrientDraft = (n?: ProductNutrition | null) =>
  Object.fromEntries(NUTRIENTS.map(([key]) => [key, text(n?.[key])])) as ProductDraft["nutrients"]
export const nutritionOf = (d: ProductDraft): ProductNutrition => ({
  basis: d.basis,
  unitName: d.unitName,
  servingSize: number(d.servingSize),
  ...Object.fromEntries(NUTRIENTS.map(([key]) => [key, number(d.nutrients[key])])),
})
// Rows with a name and an amount. The rest were left blank.
export const filledUnits = (rows: ReadonlyArray<UnitRow>) =>
  rows.filter((r) => r.name.trim() && r.amount.trim())

export function ProductForm({
  value,
  onChange,
  tagOptions,
  open,
  onOpenChange,
  errors,
}: ProductFormProps) {
  const id = useId()
  const set = (part: Partial<ProductDraft>) => onChange({ ...value, ...part })
  const setUnit = (row: UnitRow, part: Partial<UnitRow>) =>
    set({ units: value.units.map((r) => (r === row ? { ...r, ...part } : r)) })
  // Brings an opened section into view once it has its height.
  const sections = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const wait = setTimeout(() => {
      const box = sections.current?.querySelector("[aria-expanded=true]")?.parentElement
      box?.scrollIntoView({ block: "nearest", behavior: "smooth" })
    }, 280)
    return () => clearTimeout(wait)
  }, [open])
  const first = filledUnits(value.units)[0]
  const days = Number(value.shelfLifeDays)

  const units = (
    <div className="flex flex-col gap-3">
      <p>Tell us how much is in one, so recipes know what you have left.</p>
      <ul className="flex flex-col gap-4 sm:gap-2.5">
        {value.units.map((row, i) => (
          <li
            key={row.id}
            className="flex flex-wrap items-center gap-2 text-base font-semibold text-foreground sm:flex-nowrap"
          >
            <span className="w-3 text-center">1</span>
            <Input
              aria-label="Unit name"
              autoComplete="off"
              maxLength={50}
              placeholder={i ? "cup" : "jar"}
              value={row.name}
              onChange={(e) => setUnit(row, { name: e.target.value })}
              className="h-11! min-w-0 flex-1 px-3!"
            />
            <IconButton
              variant="ghost"
              size="sm"
              aria-label={`Remove ${row.name.trim() || "this unit"}`}
              onClick={() => set({ units: value.units.filter((r) => r !== row) })}
              className="shrink-0 sm:order-last"
            >
              <X />
            </IconButton>
            <span aria-hidden="true" className="h-0 w-full sm:hidden" />
            <span className="w-3 text-center">=</span>
            <Input
              aria-label={`Amount in 1 ${row.name.trim() || "unit"}`}
              autoComplete="off"
              inputMode="decimal"
              placeholder="0"
              value={row.amount}
              onChange={(e) => setUnit(row, { amount: digits(e.target.value) })}
              className="h-11! min-w-0 flex-1 px-3! sm:w-18! sm:flex-none"
            />
            <Select
              title="Unit"
              value={row.unit}
              onValueChange={(unit) => setUnit(row, { unit })}
              options={[...new Set([...STANDARD, row.unit])].map((unit) => ({
                value: unit,
                label: unit,
              }))}
              className="w-24 shrink-0 font-normal [&>button]:h-11 [&>button]:px-3"
            />
          </li>
        ))}
      </ul>
      {errors?.units ? (
        <p role="alert" className="text-destructive">
          {errors.units}
        </p>
      ) : null}
      <Button
        variant="ghost"
        size="sm"
        onClick={() =>
          set({
            units: [...value.units, { id: `u${Date.now()}`, name: "", amount: "", unit: "g" }],
          })
        }
        className="self-start"
      >
        <Plus aria-hidden="true" className="mr-1.5 size-4" />
        Add another
      </Button>
    </div>
  )
  const count = (label: string, key: "shelfLifeDays" | "openedShelfLifeDays") => (
    <Field
      label={label}
      autoComplete="off"
      inputMode="numeric"
      rightSlot={<span className="text-sm">days</span>}
      value={value[key]}
      onChange={(e) => set({ [key]: e.target.value.replace(/\D/g, "") })}
      className="pr-14!"
    />
  )
  const life = (
    <div className="grid grid-cols-2 gap-3">
      {count("Lasts", "shelfLifeDays")}
      {count("Once opened", "openedShelfLifeDays")}
    </div>
  )
  const nutrition = (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <span className="font-medium text-foreground">Amounts are per</span>
        <SegmentedControl
          value={value.basis}
          onValueChange={(basis) => set({ basis })}
          options={[
            { value: "g", label: "100 g" },
            { value: "ml", label: "100 ml" },
            ...(value.unitName ? [{ value: "unit" as const, label: `1 ${value.unitName}` }] : []),
          ]}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field
          label={`Serving size (${value.basis === "unit" ? value.unitName : value.basis})`}
          autoComplete="off"
          inputMode="decimal"
          value={value.servingSize}
          onChange={(e) => set({ servingSize: digits(e.target.value) })}
        />
        {NUTRIENTS.map(([key, label, unit]) => (
          <Field
            key={key}
            label={`${label} (${unit})`}
            autoComplete="off"
            inputMode="decimal"
            value={value.nutrients[key]}
            onChange={(e) =>
              set({ nutrients: { ...value.nutrients, [key]: digits(e.target.value) } })
            }
          />
        ))}
      </div>
    </div>
  )

  return (
    <div className="flex flex-col gap-4">
      <Field
        label="Name"
        id={`${id}-name`}
        autoComplete="off"
        value={value.name}
        error={errors?.name}
        onChange={(e) => set({ name: e.target.value })}
      />
      <Field
        label="Brand (optional)"
        autoComplete="off"
        value={value.brand}
        onChange={(e) => set({ brand: e.target.value })}
      />
      <TagSelect
        label="Tags (optional)"
        value={value.tags}
        onChange={(tags) => set({ tags })}
        options={tagOptions}
      />
      <Checkbox
        checked={value.isNonFood}
        onCheckedChange={(isNonFood) => set({ isNonFood })}
        className="min-h-11 self-start text-sm"
      >
        Not a food item
      </Checkbox>
      <div ref={sections}>
        <Accordion
          numbered={false}
          openId={open}
          onOpenChange={(next) => onOpenChange(next as ProductFormSection | null)}
          items={[
            {
              id: "units",
              title: "How it's measured",
              meta: first ? `1 ${first.name.trim()} = ${first.amount} ${first.unit}` : undefined,
              content: units,
            },
            {
              id: "life",
              title: "How long it lasts",
              meta: days ? `${days} ${days === 1 ? "day" : "days"}` : undefined,
              content: life,
            },
            ...(value.isNonFood
              ? []
              : [{ id: "nutrition", title: "Nutrition", content: nutrition }]),
          ]}
        />
      </div>
    </div>
  )
}
