import type { AbstractPowerSyncDatabase } from "@powersync/common"
import { setProductTags, tagNameProblem } from "./tags"

// Form state, validation, and local writes for products, shared by the web and
// mobile product screens so the two can't drift. Only the rendering differs.

// Nutrition amounts in display order. All are per 100 g or 100 ml of product,
// or per 1 of the product's nutrition unit.
export const NUTRITION_FIELDS = [
  { column: "calories_kcal", label: "Calories", unit: "kcal" },
  { column: "protein_g", label: "Protein", unit: "g" },
  { column: "carbs_g", label: "Carbs", unit: "g" },
  { column: "sugar_g", label: "Sugar", unit: "g" },
  { column: "fiber_g", label: "Fiber", unit: "g" },
  { column: "fat_g", label: "Fat", unit: "g" },
  { column: "saturated_fat_g", label: "Saturated fat", unit: "g" },
  { column: "sodium_mg", label: "Sodium", unit: "mg" },
] as const

export type AmountColumn = (typeof NUTRITION_FIELDS)[number]["column"] | "serving_size"
export type NutritionBasis = "g" | "ml" | "unit"

// The units nutrition facts can be "per 1" of: any unit in one of the
// product's conversions (so the app knows how it relates to the rest), except
// metric mass and volume, which have "per 100 g" and "per 100 ml". Plus the
// product's current nutrition unit, so it stays listed if its conversion goes.
export type NutritionUnit = { id: string; name: string }
export const NUTRITION_UNITS_QUERY = `
  SELECT u.id, u.name FROM unit u
  WHERE u.abbreviation NOT IN ('g', 'kg', 'mL', 'L') AND (
    u.id IN (SELECT from_unit_id FROM product_conversion WHERE product_id = ?1
             UNION SELECT to_unit_id FROM product_conversion WHERE product_id = ?1)
    OR u.id = (SELECT nutrition_unit_id FROM product WHERE id = ?1))
  ORDER BY lower(u.name)`

const AMOUNT_COLUMNS: AmountColumn[] = ["serving_size", ...NUTRITION_FIELDS.map((f) => f.column)]

export type ProductRow = {
  id: string
  name: string
  is_non_food: number | null
  nutrition_basis: NutritionBasis | null
  nutrition_unit_id: string | null
  shelf_life_days: number | null
  opened_shelf_life_days: number | null
} & Record<AmountColumn, number | null>

export const PRODUCTS_QUERY = `SELECT id, name, is_non_food, nutrition_basis, nutrition_unit_id, shelf_life_days, opened_shelf_life_days, ${AMOUNT_COLUMNS.join(", ")} FROM product ORDER BY lower(name)`

export type ProductForm = {
  name: string
  isNonFood: boolean
  // Null only for an existing product whose amounts have no known basis.
  basis: NutritionBasis | null
  // The unit when basis is "unit".
  basisUnitId: string | null
  // Raw text as typed; blank means unknown.
  amounts: Record<AmountColumn, string>
  // Default shelf life in days, as typed; blank means not set.
  shelfLifeDays: string
  openedShelfLifeDays: string
  // Tag names; new ones are created on save.
  tags: string[]
}

// `tags` are the product's current tag names, when editing.
export function toProductForm(row?: ProductRow, tags: string[] = []): ProductForm {
  const amounts = Object.fromEntries(
    AMOUNT_COLUMNS.map((column) => [column, row?.[column]?.toString() ?? ""]),
  ) as Record<AmountColumn, string>
  const hasAmounts = Object.values(amounts).some(Boolean)
  return {
    name: row?.name ?? "",
    isNonFood: Boolean(row?.is_non_food),
    basis: row?.nutrition_basis ?? (hasAmounts ? null : "g"),
    basisUnitId: row?.nutrition_unit_id ?? null,
    amounts,
    shelfLifeDays: row?.shelf_life_days?.toString() ?? "",
    openedShelfLifeDays: row?.opened_shelf_life_days?.toString() ?? "",
    tags,
  }
}

// Accepts a decimal comma, which some phone keypads produce. Two decimals at
// most, so "1,000" is rejected rather than silently read as 1.
const AMOUNT_PATTERN = /^(\d+([.,]\d{0,2})?|[.,]\d{1,2})$/

type DetailValues = Record<string, string | number | null>

const DAYS_PATTERN = /^\d{1,5}$/

function shelfLife(text: string, label: string): number | null {
  const trimmed = text.trim()
  if (!trimmed) return null
  const days = Number(trimmed)
  if (!DAYS_PATTERN.test(trimmed) || days < 1 || days > 36_500) {
    throw new FormError(`${label} must be a whole number of days.`)
  }
  return days
}

// Throws FormError with a user-facing message when an amount isn't valid.
function toDetailValues(form: ProductForm): DetailValues {
  const values: DetailValues = {
    is_non_food: form.isNonFood ? 1 : 0,
    nutrition_basis: null,
    nutrition_unit_id: null,
    shelf_life_days: shelfLife(form.shelfLifeDays, "Lasts"),
    opened_shelf_life_days: shelfLife(form.openedShelfLifeDays, "Lasts once opened"),
  }
  for (const column of AMOUNT_COLUMNS) {
    values[column] = null
    const text = form.amounts[column].trim()
    // Nutrition doesn't apply to non-food items, so saving one clears it.
    if (form.isNonFood || !text) continue
    const label = NUTRITION_FIELDS.find((f) => f.column === column)?.label ?? "Serving size"
    if (!AMOUNT_PATTERN.test(text)) {
      throw new FormError(`${label} must be a number with at most two decimals.`)
    }
    const amount = Number(text.replace(",", "."))
    if (column === "serving_size" && amount === 0) {
      throw new FormError("Serving size must be more than zero.")
    }
    values[column] = amount
    values.nutrition_basis = form.basis
    values.nutrition_unit_id = form.basis === "unit" ? form.basisUnitId : null
  }
  if (values.nutrition_basis === "unit" && !values.nutrition_unit_id) {
    throw new FormError("Choose what the nutrition amounts are per.")
  }
  return values
}

class FormError extends Error {}

// Write the form to local SQLite: an insert for a new product, an update for an
// existing one. Returns a message to show the user, or null once saved.
export async function saveProduct(
  db: AbstractPowerSyncDatabase,
  form: ProductForm,
  target: { id: string; isNew: boolean },
): Promise<string | null> {
  const name = form.name.trim()
  if (!name) return "Name is required."

  let details: DetailValues
  try {
    details = toDetailValues(form)
  } catch (err) {
    if (err instanceof FormError) return err.message
    throw err
  }
  const tags = form.tags.map((t) => t.trim()).filter(Boolean)
  for (const tag of tags) {
    const problem = tagNameProblem(tag)
    if (problem) return problem
  }

  // Local SQLite doesn't enforce the server's (household_id, lower(name)) unique
  // index. Without this check a duplicate would succeed locally, then fail on
  // upload and get silently dropped by the connector's fatal-error path. Another
  // device can still win a race; that resolves server-side.
  const existing = await db.getOptional<{ id: string }>(
    "SELECT id FROM product WHERE lower(name) = lower(?) AND id != ? LIMIT 1",
    [name, target.id],
  )
  if (existing) return `"${name}" is already in your list.`

  const now = new Date().toISOString()
  const values: DetailValues = { name, ...details, updated_at: now }
  await db.writeTransaction(async (tx) => {
    if (target.isNew) {
      const row: DetailValues = { id: target.id, ...values, created_at: now }
      const columns = Object.keys(row)
      await tx.execute(
        `INSERT INTO product (${columns.join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`,
        Object.values(row),
      )
    } else {
      const assignments = Object.keys(values).map((column) => `${column} = ?`)
      await tx.execute(`UPDATE product SET ${assignments.join(", ")} WHERE id = ?`, [
        ...Object.values(values),
        target.id,
      ])
    }
    await setProductTags(tx, target.id, tags)
  })
  return null
}
