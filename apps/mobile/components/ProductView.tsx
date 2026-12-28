import { fontSizes, mobileFonts, primitives, semantics } from "@kitchen-manager/design-tokens"
import { type ReactNode, useState } from "react"
import { StyleSheet, Text, View, type ViewStyle } from "react-native"
import { Badge } from "./Badge"
import { EmptyState } from "./EmptyState"
import { FactTile } from "./FactTile"
import { SegmentedControl } from "./SegmentedControl"

// RN mirror of apps/web/src/components/product-view.tsx — single-product
// detail card: name, brand + tags, shelf life, and a nutrition facts table.
// Presentational and controlled by props; the caller maps a product row onto
// `ProductViewData`.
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
  style?: ViewStyle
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

export function ProductView({ product, actions, style }: ProductViewProps) {
  const { nutrition } = product
  const showNutrition = !product.isNonFood && hasNutrition(nutrition)

  return (
    <View style={[styles.card, style]}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          {product.brand ? <Text style={styles.eyebrow}>{product.brand}</Text> : null}
          <Text style={styles.title} accessibilityRole="header">
            {product.name}
          </Text>
          {product.isNonFood || product.barcode ? (
            <View style={styles.meta}>
              {product.isNonFood ? (
                <Badge variant="neutral">
                  {/* Badge wraps children in its own Text; the inner one
                      inherits that style and satisfies the raw-text lint. */}
                  <Text>Non-food</Text>
                </Badge>
              ) : null}
              {product.barcode ? <Text style={styles.barcode}>{product.barcode}</Text> : null}
            </View>
          ) : null}
        </View>
        {actions ? <View style={styles.actions}>{actions}</View> : null}
      </View>

      <ShelfLife days={product.shelfLifeDays} openedDays={product.openedShelfLifeDays} />

      {product.isNonFood ? null : showNutrition && nutrition ? (
        <NutritionFacts nutrition={nutrition} />
      ) : (
        <EmptyState>
          <Text>No nutrition facts recorded for this product.</Text>
        </EmptyState>
      )}
    </View>
  )
}

// The pieces below are exported so the product page can place them on their own.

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
  // Web switches 1 → 2 columns at 400px; phones sit around that, so wrap with
  // a min width and let the tiles share the row when they fit.
  return (
    <View style={styles.shelf}>
      {days != null ? (
        <FactTile label="Lasts" value={formatDays(days)} style={styles.shelfTile} />
      ) : null}
      {openedDays != null ? (
        <FactTile label="After opening" value={formatDays(openedDays)} style={styles.shelfTile} />
      ) : null}
    </View>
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
  const visibleRows = ROWS.filter((row) => nutrition[row.key] != null)

  return (
    <View style={styles.section} accessibilityLabel="Nutrition facts">
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle} accessibilityRole="header">
          Nutrition facts
        </Text>
        {canScale ? (
          <SegmentedControl
            value={mode}
            onValueChange={setMode}
            options={[
              { value: "serving", label: "Serving" },
              { value: "base", label: baseShort },
            ]}
          />
        ) : null}
      </View>
      <Text style={styles.basis}>
        {mode === "serving" && servingLabel ? servingLabel : baseLabel}
      </Text>
      <View style={styles.table} accessibilityRole="list">
        {visibleRows.map((row, index) => {
          const value = nutrition[row.key] ?? 0
          const amount = `${formatAmount(value * scale)} ${row.unit}`
          return (
            <View
              key={row.key}
              accessible
              accessibilityLabel={`${row.label}, ${amount}`}
              style={[styles.row, index > 0 && styles.rowDivider]}
            >
              <Text style={row.indent ? styles.rowLabelIndent : styles.rowLabel}>{row.label}</Text>
              <Text style={styles.rowValue}>{amount}</Text>
            </View>
          )
        })}
      </View>
    </View>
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

const styles = StyleSheet.create({
  card: {
    backgroundColor: semantics.surface,
    borderColor: semantics.border,
    borderRadius: 24,
    borderWidth: 1,
    gap: 24,
    padding: 16,
    width: "100%",
  },
  header: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
  },
  headerText: { flex: 1, gap: 4, minWidth: 0 },
  eyebrow: {
    color: primitives.forest[700],
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes["2xs"],
    letterSpacing: fontSizes["2xs"] * 0.06,
    textTransform: "uppercase",
  },
  title: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes["2xl"],
  },
  meta: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 4,
  },
  barcode: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.xs,
    fontVariant: ["tabular-nums"],
  },
  actions: { alignItems: "center", flexDirection: "row", flexShrink: 0, gap: 8 },
  shelf: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  shelfTile: { flexBasis: 150, flexGrow: 1 },
  section: { gap: 12 },
  sectionHeader: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    justifyContent: "space-between",
  },
  sectionTitle: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes.lg,
  },
  basis: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
  },
  table: {
    backgroundColor: semantics.inputBackground,
    borderColor: semantics.border,
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
  },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
    minHeight: 44,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  rowDivider: { borderTopColor: semantics.border, borderTopWidth: 1 },
  rowLabel: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.sm,
  },
  rowLabelIndent: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
    paddingLeft: 16,
  },
  rowValue: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansMedium,
    fontSize: fontSizes.sm,
    fontVariant: ["tabular-nums"],
  },
})
