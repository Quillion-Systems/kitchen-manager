import { useState } from "react"
import { FactTile } from "./fact-tile"
import { SegmentedControl } from "./segmented-control"

// Two of the facts about a product that ProductDetail shows: how long it lasts
// and its nutrition.
//
// Nutrition amounts follow the data model: they are stored per 100 g, per
// 100 ml, or per 1 of a named unit ("per 1 egg"), and `servingSize` (in that
// same unit) lets us also show a per-serving column:
//   per serving = value * servingSize / 100   (g, ml)
//   per serving = value * servingSize         (unit)

export type NutritionBasis = "g" | "ml" | "unit"

export type ProductNutrition = {
  basis: NutritionBasis
  // Name of the unit when basis is "unit" ("egg"); ignored otherwise.
  unitName?: string
  servingSize?: number | null
  caloriesKcal?: number | null
  proteinG?: number | null
  carbsG?: number | null
  sugarG?: number | null
  fiberG?: number | null
  fatG?: number | null
  saturatedFatG?: number | null
  sodiumMg?: number | null
}

type NutrientKey = Exclude<keyof ProductNutrition, "basis" | "unitName" | "servingSize">

// Display order. `indent` nests a sub-nutrient under its parent, like a label.
const ROWS: Array<{ key: NutrientKey; label: string; unit: string; indent?: boolean }> = [
  { key: "caloriesKcal", label: "Calories", unit: "kcal" },
  { key: "fatG", label: "Fat", unit: "g" },
  { key: "saturatedFatG", label: "Saturated fat", unit: "g", indent: true },
  { key: "carbsG", label: "Carbs", unit: "g" },
  { key: "sugarG", label: "Sugar", unit: "g", indent: true },
  { key: "fiberG", label: "Fiber", unit: "g", indent: true },
  { key: "proteinG", label: "Protein", unit: "g" },
  { key: "sodiumMg", label: "Sodium", unit: "mg" },
]

// Whether any amount is filled in; a product can have a nutrition row that's blank.
export function hasNutrition(nutrition?: ProductNutrition | null): boolean {
  return !!nutrition && ROWS.some((row) => nutrition[row.key] != null)
}

export function ShelfLife({
  days,
  openedDays,
}: {
  days?: number | null
  openedDays?: number | null
}) {
  if (days == null && openedDays == null) return null
  return (
    <dl className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2">
      {days != null ? <FactTile label="Lasts" value={formatDays(days)} /> : null}
      {openedDays != null ? (
        <FactTile label="After opening" value={formatDays(openedDays)} />
      ) : null}
    </dl>
  )
}

export function NutritionFacts({ nutrition }: { nutrition: ProductNutrition }) {
  const serving = nutrition.servingSize ?? null
  const canScale = serving != null && serving > 0
  const [mode, setMode] = useState<"base" | "serving">(canScale ? "serving" : "base")
  const scale = mode === "serving" && canScale ? servingFactor(nutrition.basis, serving) : 1

  const baseLabel =
    nutrition.basis === "unit"
      ? `Per 1 ${nutrition.unitName ?? "unit"}`
      : `Per 100 ${nutrition.basis}`
  const baseShort =
    nutrition.basis === "unit" ? `1 ${nutrition.unitName ?? "unit"}` : `100 ${nutrition.basis}`
  const servingUnit = nutrition.basis === "unit" ? (nutrition.unitName ?? "unit") : nutrition.basis
  const servingLabel = canScale ? `Per serving (${formatAmount(serving)} ${servingUnit})` : null

  return (
    <section className="flex flex-col gap-3" aria-label="Nutrition facts">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-extrabold text-foreground">Nutrition facts</h3>
        {canScale ? (
          <SegmentedControl
            value={mode}
            onValueChange={(value) => setMode(value as "base" | "serving")}
            options={[
              { value: "serving", label: "Serving" },
              { value: "base", label: baseShort },
            ]}
          />
        ) : null}
      </div>
      <p className="text-sm text-muted-foreground">
        {mode === "serving" && servingLabel ? servingLabel : baseLabel}
      </p>
      <ul className="overflow-hidden rounded-2xl border border-border bg-input-background">
        {ROWS.map((row) => {
          const value = nutrition[row.key]
          if (value == null) return null
          return (
            <li
              key={row.key}
              className="flex min-h-[44px] items-center justify-between gap-3 border-t border-border px-4 py-2 first:border-t-0"
            >
              <span
                className={
                  row.indent
                    ? "pl-4 text-sm text-muted-foreground"
                    : "text-sm font-bold text-foreground"
                }
              >
                {row.label}
              </span>
              <span className="text-sm font-medium tabular-nums text-foreground">
                {formatAmount(value * scale)} {row.unit}
              </span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function servingFactor(basis: NutritionBasis, servingSize: number): number {
  return basis === "unit" ? servingSize : servingSize / 100
}

function formatAmount(value: number): string {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(value)
}

function formatDays(days: number): string {
  return days === 1 ? "1 day" : `${days} days`
}
