import { type ReactNode, useState } from "react"
import { Badge } from "./badge"
import { SegmentedControl } from "./segmented-control"

// Single-product detail card: name, brand + tags, shelf life, and a nutrition
// facts table. Presentational and controlled by props, like ShoppingList; the
// caller maps a product row onto `ProductViewData`.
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

export type ProductViewData = {
  name: string
  brand?: string | null
  barcode?: string | null
  isNonFood?: boolean
  shelfLifeDays?: number | null
  openedShelfLifeDays?: number | null
  nutrition?: ProductNutrition | null
}

export type ProductViewProps = {
  product: ProductViewData
  // Slot for edit / delete buttons in the header.
  actions?: ReactNode
  className?: string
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

export function ProductView({ product, actions, className }: ProductViewProps) {
  const { nutrition } = product
  const hasNutrition =
    !product.isNonFood && !!nutrition && ROWS.some((row) => nutrition[row.key] != null)

  return (
    <article
      className={`flex w-full flex-col gap-6 rounded-3xl border border-border bg-surface p-4 sm:p-6 ${className ?? ""}`}
    >
      <header className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          {product.brand ? (
            <span className="text-2xs font-normal uppercase tracking-[0.06em] text-forest-700">
              {product.brand}
            </span>
          ) : null}
          <h2 className="text-2xl font-extrabold text-foreground">{product.name}</h2>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            {product.isNonFood ? <Badge variant="neutral">Non-food</Badge> : null}
            {product.barcode ? (
              <span className="font-mono text-xs text-muted-foreground">{product.barcode}</span>
            ) : null}
          </div>
        </div>
        {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
      </header>

      <ShelfLife days={product.shelfLifeDays} openedDays={product.openedShelfLifeDays} />

      {product.isNonFood ? null : hasNutrition && nutrition ? (
        <NutritionFacts nutrition={nutrition} />
      ) : (
        <p className="rounded-2xl border border-dashed border-input px-6 py-8 text-center text-sm text-muted-foreground">
          No nutrition facts recorded for this product.
        </p>
      )}
    </article>
  )
}

function ShelfLife({ days, openedDays }: { days?: number | null; openedDays?: number | null }) {
  if (days == null && openedDays == null) return null
  return (
    <dl className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2">
      {days != null ? <Fact label="Lasts" value={formatDays(days)} /> : null}
      {openedDays != null ? <Fact label="After opening" value={formatDays(openedDays)} /> : null}
    </dl>
  )
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-2xl bg-input-background px-4 py-3">
      <dt className="text-2xs font-normal uppercase tracking-[0.06em] text-forest-700">{label}</dt>
      <dd className="text-[15px] font-bold text-foreground">{value}</dd>
    </div>
  )
}

function NutritionFacts({ nutrition }: { nutrition: ProductNutrition }) {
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
                    : "text-[15px] font-bold text-foreground"
                }
              >
                {row.label}
              </span>
              <span className="font-mono text-sm font-medium text-foreground">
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
