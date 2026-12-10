import { RECIPE_LIMITS } from "@kitchen-manager/validation"
import type { AbstractPowerSyncDatabase } from "@powersync/common"
import { type AmountEvent, withAmountLeft } from "./history"
import type { InventoryListRow } from "./inventory"
import type { GraphConversion, GraphUnit } from "./product-units"
import { setTags, tagNameProblem } from "./tags"

// Recipes, shared by the web and mobile screens: the queries to show them, the
// form state, validation, and the local writes. A recipe is saved as a whole
// form in one local transaction (the recipe row, then its ingredient, step and
// tag rows), and each row uploads on its own (see the connector).

type Db = Pick<AbstractPowerSyncDatabase, "execute" | "get" | "getAll" | "getOptional">

// ---------------------------------------------------------------------------
// Reading

// Every recipe, for the list. `yields_name` is the product it makes, if any.
export type RecipeListRow = {
  id: string
  title: string
  servings: number | null
  prep_minutes: number | null
  cook_minutes: number | null
  image_url: string | null
  yields_name: string | null
}
export const RECIPES_QUERY = `
  SELECT r.id, r.title, r.servings, r.prep_minutes, r.cook_minutes, r.image_url,
    p.name AS yields_name
  FROM recipe r LEFT JOIN product p ON p.id = r.yields_product_id
  ORDER BY lower(r.title)`

// One recipe (?1 = its id).
export type RecipeRow = {
  id: string
  title: string
  description: string | null
  servings: number | null
  prep_minutes: number | null
  cook_minutes: number | null
  notes: string | null
  image_url: string | null
  source_url: string | null
  yields_product_id: string | null
  yields_name: string | null
  yield_amount: number | null
  yield_unit_id: string | null
  yield_unit_name: string | null
  created_by: string | null
}
export const RECIPE_QUERY = `
  SELECT r.id, r.title, r.description, r.servings, r.prep_minutes, r.cook_minutes, r.notes,
    r.image_url, r.source_url, r.yields_product_id, p.name AS yields_name, r.yield_amount,
    r.yield_unit_id, u.abbreviation AS yield_unit_name, r.created_by
  FROM recipe r
  LEFT JOIN product p ON p.id = r.yields_product_id
  LEFT JOIN unit u ON u.id = r.yield_unit_id
  WHERE r.id = ?1`

// A recipe's ingredients in order (?1 = recipe id). `display_name` is the
// product's name for a tracked ingredient, else its own name; `unit_label` is
// the unit's abbreviation ("g"; a product's own unit's is its name) or the
// free-text unit. A product deleted on this device but
// not yet detached by the server shows as "Deleted product".
export type IngredientRow = {
  id: string
  product_id: string | null
  name: string | null
  display_name: string
  amount: number | null
  unit_id: string | null
  unit_text: string | null
  unit_label: string | null
  note: string | null
  section: string | null
  position: number
}
export const RECIPE_INGREDIENTS_QUERY = `
  SELECT i.id, i.product_id, i.name,
    coalesce(p.name, i.name, 'Deleted product') AS display_name,
    i.amount, i.unit_id, i.unit_text, coalesce(u.abbreviation, i.unit_text) AS unit_label,
    i.note, i.section, i.position
  FROM recipe_ingredient i
  LEFT JOIN product p ON p.id = i.product_id
  LEFT JOIN unit u ON u.id = i.unit_id
  WHERE i.recipe_id = ?1
  ORDER BY i.position, i.id`

export type StepRow = { id: string; text: string; section: string | null; position: number }
export const RECIPE_STEPS_QUERY = `
  SELECT id, text, section, position FROM recipe_step
  WHERE recipe_id = ?1
  ORDER BY position, id`

// The recipe's tag names (?1 = recipe id).
export const RECIPE_TAG_NAMES_QUERY = `
  SELECT t.name FROM recipe_tag_link l JOIN recipe_tag t ON t.id = l.tag_id
  WHERE l.recipe_id = ?1
  ORDER BY lower(t.name)`

// ---------------------------------------------------------------------------
// The form

// One ingredient line as typed. `id` is null for a line added in this form.
// Either `productId` is set (tracked) or `name` is the line's own name.
export type IngredientForm = {
  id: string | null
  productId: string | null
  name: string
  amount: string
  unitId: string | null
  unitText: string
  note: string
  section: string
}

export type StepForm = { id: string | null; text: string; section: string }

export type RecipeForm = {
  title: string
  description: string
  // Blank allowed only when the recipe makes a product.
  servings: string
  prepMinutes: string
  cookMinutes: string
  notes: string
  imageUrl: string
  sourceUrl: string
  yieldsProductId: string | null
  yieldAmount: string
  yieldUnitId: string | null
  tags: string[]
  ingredients: IngredientForm[]
  steps: StepForm[]
}

export function toRecipeForm(
  row?: RecipeRow,
  ingredients: IngredientRow[] = [],
  steps: StepRow[] = [],
  tags: string[] = [],
): RecipeForm {
  const text = (value: string | number | null | undefined) => value?.toString() ?? ""
  return {
    title: row?.title ?? "",
    description: text(row?.description),
    servings: row ? text(row.servings) : "1",
    prepMinutes: text(row?.prep_minutes),
    cookMinutes: text(row?.cook_minutes),
    notes: text(row?.notes),
    imageUrl: text(row?.image_url),
    sourceUrl: text(row?.source_url),
    yieldsProductId: row?.yields_product_id ?? null,
    yieldAmount: text(row?.yield_amount),
    yieldUnitId: row?.yield_unit_id ?? null,
    tags,
    ingredients: ingredients.map((i) => ({
      id: i.id,
      productId: i.product_id,
      // A linked line shows its product's name in the editor.
      name: i.product_id ? i.display_name : (i.name ?? ""),
      amount: text(i.amount),
      unitId: i.unit_id,
      unitText: i.unit_text ?? "",
      note: text(i.note),
      section: text(i.section),
    })),
    steps: steps.map((s) => ({ id: s.id, text: s.text, section: text(s.section) })),
  }
}

export const emptyIngredient = (): IngredientForm => ({
  id: null,
  productId: null,
  name: "",
  amount: "",
  unitId: null,
  unitText: "",
  note: "",
  section: "",
})

export const emptyStep = (): StepForm => ({ id: null, text: "", section: "" })

class FormError extends Error {}

// "2", "1.5", "1,5" (a phone keypad's decimal comma), "1/2" or "1 1/2". Up to
// two decimals, so "1,000" is refused rather than read as 1; smaller amounts
// can be fractions ("1/8").
const DECIMAL = /^(\d+([.,]\d{1,2})?|[.,]\d{1,2})$/
const FRACTION = /^(?:(\d+)\s+)?(\d+)\/(\d+)$/

export function parseAmount(raw: string): number | null {
  const text = raw.trim()
  if (!text) return null
  if (DECIMAL.test(text)) return Number(text.replace(",", "."))
  const fraction = FRACTION.exec(text)
  if (fraction) {
    const [, whole, top, bottom] = fraction
    if (Number(bottom) === 0) return Number.NaN
    return Number(whole ?? 0) + Number(top) / Number(bottom)
  }
  return Number.NaN
}

function amountOf(raw: string, label: string): number | null {
  const amount = parseAmount(raw)
  if (amount === null) return null
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new FormError(`${label} must be a number above zero, like 2, 1.5 or 1/2.`)
  }
  return amount
}

function wholeNumber(raw: string, label: string, min: number, max: number): number | null {
  const text = raw.trim()
  if (!text) return null
  const value = Number(text)
  if (!/^\d+$/.test(text) || value < min || value > max) {
    throw new FormError(`${label} must be a whole number from ${min} to ${max}.`)
  }
  return value
}

function textOf(raw: string, label: string, max: number): string | null {
  const text = raw.trim()
  if (text.length > max) throw new FormError(`${label} must be ${max} characters or fewer.`)
  return text || null
}

type RecipeValues = Record<string, string | number | null>
type LineValues = Record<string, string | number | null>
export type RecipeRows = {
  recipe: RecipeValues
  ingredients: { id: string | null; values: LineValues }[]
  steps: { id: string | null; values: LineValues }[]
  tags: string[]
}

// Checks the form and turns it into the rows to write, or throws FormError.
// Blank ingredient and step lines are dropped. Positions follow the form's
// order.
function toRows(form: RecipeForm): RecipeRows {
  const title = textOf(form.title, "Title", RECIPE_LIMITS.title)
  if (!title) throw new FormError("Title is required.")
  const servings = wholeNumber(form.servings, "Servings", 1, RECIPE_LIMITS.servings)
  const makes = form.yieldsProductId || null
  if (servings === null && !makes) {
    throw new FormError("Servings is required, unless the recipe makes a product.")
  }
  const recipe: RecipeValues = {
    title,
    description: textOf(form.description, "Description", RECIPE_LIMITS.description),
    servings,
    prep_minutes: wholeNumber(form.prepMinutes, "Prep time", 0, RECIPE_LIMITS.minutes),
    cook_minutes: wholeNumber(form.cookMinutes, "Cook time", 0, RECIPE_LIMITS.minutes),
    notes: textOf(form.notes, "Notes", RECIPE_LIMITS.notes),
    image_url: textOf(form.imageUrl, "Image link", RECIPE_LIMITS.url),
    source_url: textOf(form.sourceUrl, "Source link", RECIPE_LIMITS.url),
    yields_product_id: makes,
    yield_amount: makes ? amountOf(form.yieldAmount, "How much it makes") : null,
    yield_unit_id: makes ? form.yieldUnitId : null,
  }

  const ingredients = form.ingredients
    .filter((line) => line.productId || line.name.trim())
    .map((line, index) => {
      const label = `Ingredient ${index + 1}`
      const unitText = textOf(line.unitText, `${label}'s unit`, RECIPE_LIMITS.unitText)
      return {
        id: line.id,
        values: {
          product_id: line.productId,
          name: line.productId
            ? null
            : textOf(line.name, `${label}'s name`, RECIPE_LIMITS.ingredientName),
          amount: amountOf(line.amount, `${label}'s amount`),
          // A typed unit replaces a picked one.
          unit_id: unitText ? null : line.unitId,
          unit_text: unitText,
          note: textOf(line.note, `${label}'s note`, RECIPE_LIMITS.ingredientNote),
          section: textOf(line.section, `${label}'s section`, RECIPE_LIMITS.section),
          position: index,
        },
      }
    })

  const steps = form.steps
    .filter((step) => step.text.trim())
    .map((step, index) => ({
      id: step.id,
      values: {
        text: textOf(step.text, `Step ${index + 1}`, RECIPE_LIMITS.stepText),
        section: textOf(step.section, `Step ${index + 1}'s section`, RECIPE_LIMITS.section),
        position: index,
      },
    }))

  const tags = form.tags.map((t) => t.trim()).filter(Boolean)
  for (const tag of tags) {
    const problem = tagNameProblem(tag)
    if (problem) throw new FormError(problem)
  }
  return { recipe, ingredients, steps, tags }
}

// Whether two forms would save the same, ignoring blank lines the editor adds
// for typing into. For "Discard changes?".
export function sameRecipeForm(a: RecipeForm, b: RecipeForm): boolean {
  const normal = (f: RecipeForm) =>
    JSON.stringify({
      ...f,
      ingredients: f.ingredients.filter((line) => line.productId || line.name.trim()),
      steps: f.steps.filter((step) => step.text.trim()),
    })
  return normal(a) === normal(b)
}

// The form's problem as a message to show, or null if it can be saved.
export function recipeFormProblem(form: RecipeForm): string | null {
  try {
    toRows(form)
    return null
  } catch (err) {
    if (err instanceof FormError) return err.message
    throw err
  }
}

// What to do to a recipe's stored lines to match the form: lines with no id
// are new, stored lines the form no longer has go, and the rest are updated
// with only the columns that changed (so an untouched line uploads nothing).
export type LinePlan = {
  insert: LineValues[]
  update: { id: string; changes: LineValues }[]
  remove: string[]
}
export function planLines(
  stored: (LineValues & { id: string })[],
  wanted: { id: string | null; values: LineValues }[],
): LinePlan {
  const byId = new Map(stored.map((row) => [row.id, row]))
  const plan: LinePlan = { insert: [], update: [], remove: [] }
  const kept = new Set<string>()
  for (const line of wanted) {
    const current = line.id ? byId.get(line.id) : undefined
    if (!line.id || !current) {
      plan.insert.push(line.values)
      continue
    }
    kept.add(line.id)
    const changes = Object.fromEntries(
      Object.entries(line.values).filter(([column, value]) => (current[column] ?? null) !== value),
    )
    if (Object.keys(changes).length > 0) plan.update.push({ id: line.id, changes })
  }
  for (const row of stored) if (!kept.has(row.id)) plan.remove.push(row.id)
  return plan
}

async function writeLines(
  tx: Db,
  table: "recipe_ingredient" | "recipe_step",
  recipeId: string,
  wanted: { id: string | null; values: LineValues }[],
  now: string,
) {
  const stored = await tx.getAll<LineValues & { id: string }>(
    `SELECT * FROM ${table} WHERE recipe_id = ?`,
    [recipeId],
  )
  const plan = planLines(stored, wanted)
  for (const id of plan.remove) await tx.execute(`DELETE FROM ${table} WHERE id = ?`, [id])
  for (const { id, changes } of plan.update) {
    const set = Object.keys(changes).map((column) => `${column} = ?`)
    await tx.execute(`UPDATE ${table} SET ${set.join(", ")}, updated_at = ? WHERE id = ?`, [
      ...Object.values(changes),
      now,
      id,
    ])
  }
  for (const values of plan.insert) {
    const all = { ...values, recipe_id: recipeId, created_at: now, updated_at: now }
    const names = Object.keys(all)
    await tx.execute(
      `INSERT INTO ${table} (id, ${names.join(", ")}) VALUES (uuid(), ${names.map(() => "?").join(", ")})`,
      Object.values(all),
    )
  }
}

// A product's own unit ("slice") only goes with that product. The server
// refuses anything else, which would drop the whole save, so check first.
async function unitProblem(db: Db, rows: RecipeRows): Promise<string | null> {
  const pairs = [
    {
      unitId: rows.recipe.yield_unit_id,
      productId: rows.recipe.yields_product_id,
      what: "What it makes",
    },
    ...rows.ingredients.map((line, index) => ({
      unitId: line.values.unit_id,
      productId: line.values.product_id,
      what: `Ingredient ${index + 1}`,
    })),
  ]
  for (const { unitId, productId, what } of pairs) {
    if (!unitId) continue
    const unit = await db.getOptional<{ product_id: string | null; name: string }>(
      "SELECT product_id, name FROM unit WHERE id = ?",
      [unitId],
    )
    if (unit?.product_id && unit.product_id !== productId) {
      return `${what}: "${unit.name}" is a unit of another product.`
    }
  }
  return null
}

// Writes the form to local SQLite: the recipe (inserted or updated), then its
// ingredients, steps and tags to match. Returns a message to show the user, or
// null once saved.
export async function saveRecipe(
  db: AbstractPowerSyncDatabase,
  form: RecipeForm,
  target: { id: string; isNew: boolean },
): Promise<string | null> {
  let rows: RecipeRows
  try {
    rows = toRows(form)
  } catch (err) {
    if (err instanceof FormError) return err.message
    throw err
  }
  const problem = await unitProblem(db, rows)
  if (problem) return problem
  const now = new Date().toISOString()
  await db.writeTransaction(async (tx) => {
    if (target.isNew) {
      const row = { id: target.id, ...rows.recipe, created_at: now, updated_at: now }
      const columns = Object.keys(row)
      await tx.execute(
        `INSERT INTO recipe (${columns.join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`,
        Object.values(row),
      )
    } else {
      // Only changed columns, so an unchanged recipe uploads nothing.
      const current = await tx.get<RecipeValues>("SELECT * FROM recipe WHERE id = ?", [target.id])
      const changes = Object.entries(rows.recipe).filter(
        ([column, value]) => (current[column] ?? null) !== value,
      )
      if (changes.length > 0) {
        await tx.execute(
          `UPDATE recipe SET ${changes.map(([c]) => `${c} = ?`).join(", ")}, updated_at = ? WHERE id = ?`,
          [...changes.map(([, v]) => v), now, target.id],
        )
      }
    }
    await writeLines(tx, "recipe_ingredient", target.id, rows.ingredients, now)
    await writeLines(tx, "recipe_step", target.id, rows.steps, now)
    await setTags(tx, "recipe", target.id, rows.tags)
  })
  return null
}

// Deletes the recipe. Its ingredients, steps and tag links stay but no longer
// show, since every query goes through the recipe.
export async function deleteRecipe(db: AbstractPowerSyncDatabase, id: string) {
  await db.execute("DELETE FROM recipe WHERE id = ?", [id])
}

// ---------------------------------------------------------------------------
// Editing helpers

// The editor shows sections as heading rows in the list ("For the sauce"),
// with the lines under a heading belonging to it. Stored, each line carries
// its section instead.
export type SectionRow<L> = { type: "heading"; text: string } | { type: "line"; line: L }

export function toSectionRows<L extends { section: string }>(lines: L[]): SectionRow<L>[] {
  const rows: SectionRow<L>[] = []
  let current = ""
  for (const line of lines) {
    if (line.section !== current) {
      current = line.section
      if (current) rows.push({ type: "heading", text: current })
    }
    rows.push({ type: "line", line })
  }
  return rows
}

// Lines take the heading above them; lines before any heading have none.
export function fromSectionRows<L extends { section: string }>(rows: SectionRow<L>[]): L[] {
  let current = ""
  const lines: L[] = []
  for (const row of rows) {
    if (row.type === "heading") current = row.text.trim()
    else lines.push({ ...row.line, section: current })
  }
  return lines
}

// Moves the item at `index` up (-1) or down (+1); out of range does nothing.
export function moveItem<T>(items: T[], index: number, delta: -1 | 1): T[] {
  const to = index + delta
  if (index < 0 || index >= items.length || to < 0 || to >= items.length) return items
  const next = [...items]
  const [item] = next.splice(index, 1)
  next.splice(to, 0, item as T)
  return next
}

// Products with something left in inventory, for an ingredient's In stock /
// Out badge. Takes the same rows as the inventory list.
export function productsInStock(
  rows: InventoryListRow[],
  events: AmountEvent[],
  units: GraphUnit[],
  conversions: GraphConversion[],
): Set<string> {
  const inStock = new Set<string>()
  for (const { row, amount } of withAmountLeft(rows, events, units, conversions)) {
    if (!amount.finished) inStock.add(row.product_id)
  }
  return inStock
}

// "1 hr 5 min", "45 min".
export function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest === 0 ? `${hours} hr` : `${hours} hr ${rest} min`
}

// What the recipe takes in total, when both times are known.
export function totalMinutes(row: {
  prep_minutes: number | null
  cook_minutes: number | null
}): number | null {
  if (row.prep_minutes == null && row.cook_minutes == null) return null
  return (row.prep_minutes ?? 0) + (row.cook_minutes ?? 0)
}
