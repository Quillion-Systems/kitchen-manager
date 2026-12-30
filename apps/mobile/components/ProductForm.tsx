import { fontSizes, mobileFonts, semantics } from "@kitchen-manager/design-tokens"
import { Plus, X } from "lucide-react-native"
import type { ReactNode } from "react"
import { StyleSheet, Text, View } from "react-native"
import { Accordion } from "./Accordion"
import { Button } from "./Button"
import { Checkbox } from "./Checkbox"
import { Field } from "./Field"
import { IconButton, iconButtonIconColor } from "./IconButton"
import { Input } from "./Input"
import { easeLayout } from "./motion"
import type { NutritionBasis, ProductNutrition } from "./ProductFacts"
import { SegmentedControl } from "./SegmentedControl"
import { Select } from "./Select"
import { TagSelect } from "./TagSelect"

// RN mirror of apps/web/src/components/product-form.tsx — everything about one
// product in one form: name, brand and tags on top, then how it's measured, how
// long it lasts and its nutrition, folded away. Presentational: the caller keeps
// the draft and saves it.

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
  const set = (part: Partial<ProductDraft>) => onChange({ ...value, ...part })
  const setUnit = (row: UnitRow, part: Partial<UnitRow>) =>
    set({ units: value.units.map((r) => (r === row ? { ...r, ...part } : r)) })
  const first = filledUnits(value.units)[0]
  const days = Number(value.shelfLifeDays)

  const units = (
    <View style={styles.units}>
      <Text style={styles.intro}>
        Tell us how much is in one, so recipes know what you have left.
      </Text>
      {value.units.map((row, i) => {
        const name = row.name.trim()
        return (
          <View key={row.id} style={styles.unit}>
            <View style={styles.unitLine}>
              <Text style={styles.sign}>1</Text>
              <Input
                accessibilityLabel="Unit name"
                maxLength={50}
                placeholder={i ? "cup" : "jar"}
                value={row.name}
                onChangeText={(next) => setUnit(row, { name: next })}
                containerStyle={styles.unitInput}
              />
              <IconButton
                variant="ghost"
                size="sm"
                accessibilityLabel={`Remove ${name || "this unit"}`}
                onPress={() => {
                  easeLayout()
                  set({ units: value.units.filter((r) => r !== row) })
                }}
              >
                <X size={16} color={iconButtonIconColor.ghost} />
              </IconButton>
            </View>
            <View style={styles.unitLine}>
              <Text style={styles.sign}>=</Text>
              <Input
                accessibilityLabel={`Amount in 1 ${name || "unit"}`}
                keyboardType="decimal-pad"
                placeholder="0"
                value={row.amount}
                onChangeText={(next) => setUnit(row, { amount: digits(next) })}
                containerStyle={styles.unitInput}
              />
              <Select
                title="Unit"
                accessibilityLabel="Unit"
                value={row.unit}
                onValueChange={(unit) => setUnit(row, { unit })}
                options={[...new Set([...STANDARD, row.unit])].map((unit) => ({
                  value: unit,
                  label: unit,
                }))}
                style={styles.unitSelect}
              />
            </View>
          </View>
        )
      })}
      {errors?.units ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {errors.units}
        </Text>
      ) : null}
      <View style={styles.start}>
        <Button
          variant="ghost"
          size="sm"
          accessibilityLabel="Add another"
          onPress={() => {
            easeLayout()
            set({
              units: [...value.units, { id: `u${Date.now()}`, name: "", amount: "", unit: "g" }],
            })
          }}
        >
          <Plus size={16} color={semantics.primary} />
          <Text style={styles.link}>Add another</Text>
        </Button>
      </View>
    </View>
  )
  const count = (label: string, key: "shelfLifeDays" | "openedShelfLifeDays") => (
    <View style={styles.half}>
      <Field
        label={label}
        accessibilityLabel={`${label}, in days`}
        keyboardType="number-pad"
        rightSlot={<Text style={styles.intro}>days</Text>}
        value={value[key]}
        onChangeText={(next) => set({ [key]: next.replace(/\D/g, "") })}
      />
    </View>
  )
  const life = (
    <View style={styles.grid}>
      {count("Lasts", "shelfLifeDays")}
      {count("Once opened", "openedShelfLifeDays")}
    </View>
  )
  const nutrition = (
    <View style={styles.nutrition}>
      <Text style={styles.label}>Amounts are per</Text>
      <SegmentedControl
        value={value.basis}
        onValueChange={(basis) => set({ basis })}
        options={[
          { value: "g", label: "100 g" },
          { value: "ml", label: "100 ml" },
          ...(value.unitName ? [{ value: "unit" as const, label: `1 ${value.unitName}` }] : []),
        ]}
      />
      <View style={styles.grid}>
        <View style={styles.half}>
          <Field
            label={`Serving size (${value.basis === "unit" ? value.unitName : value.basis})`}
            keyboardType="decimal-pad"
            value={value.servingSize}
            onChangeText={(next) => set({ servingSize: digits(next) })}
          />
        </View>
        {NUTRIENTS.map(([key, label, unit]) => (
          <View key={key} style={styles.half}>
            <Field
              label={`${label} (${unit})`}
              keyboardType="decimal-pad"
              value={value.nutrients[key]}
              onChangeText={(next) =>
                set({ nutrients: { ...value.nutrients, [key]: digits(next) } })
              }
            />
          </View>
        ))}
      </View>
    </View>
  )

  return (
    <>
      <Field
        label="Name"
        value={value.name}
        error={errors?.name}
        onChangeText={(name) => set({ name })}
      />
      <Field
        label="Brand (optional)"
        value={value.brand}
        onChangeText={(brand) => set({ brand })}
      />
      <TagSelect
        label="Tags (optional)"
        value={value.tags}
        onChange={(tags) => set({ tags })}
        options={tagOptions}
      />
      <Checkbox
        checked={value.isNonFood}
        onCheckedChange={(isNonFood) => {
          easeLayout()
          set({ isNonFood })
        }}
        style={styles.nonFood}
      >
        Not a food item
      </Checkbox>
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
          ...(value.isNonFood ? [] : [{ id: "nutrition", title: "Nutrition", content: nutrition }]),
        ]}
      />
    </>
  )
}

const styles = StyleSheet.create({
  error: {
    color: semantics.destructive,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
  },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 12 },
  half: { width: "48%" },
  intro: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
  },
  label: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansMedium,
    fontSize: fontSizes.sm,
  },
  link: {
    color: semantics.primary,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.sm,
  },
  nonFood: { alignSelf: "flex-start", minHeight: 44 },
  nutrition: { gap: 12 },
  sign: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.base,
    textAlign: "center",
    width: 12,
  },
  start: { alignItems: "flex-start" },
  unit: { gap: 8 },
  unitInput: { flex: 1, height: 44, paddingHorizontal: 12 },
  unitLine: { alignItems: "center", flexDirection: "row", gap: 8 },
  unitSelect: { height: 44, paddingHorizontal: 12, width: 96 },
  units: { gap: 16 },
})
