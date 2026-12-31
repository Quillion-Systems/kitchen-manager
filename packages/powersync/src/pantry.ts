import type { AbstractPowerSyncDatabase } from "@powersync/common"
import type { AmountLeft } from "./history"
import { correctAmountLeft } from "./history"
import { addLocation } from "./household"
import {
  deleteInventory,
  type InventoryListRow,
  saveInventory,
  todayInput,
  toInventoryForm,
} from "./inventory"
import {
  type AmountColumn,
  type NutritionBasis,
  type ProductRow,
  saveProduct,
  toProductForm,
} from "./product-form"
import {
  addNamedUnit,
  deleteConversion,
  roundAmount,
  saveBrand,
  saveConversion,
} from "./product-units"
import type { Tag } from "./tags"

// The Pantry, as the designed Pantry and product page take it: every product
// once, with the purchases of it ("lots") that still have something left. The
// design names units and places in words ("jar", "Fridge"); the database uses
// ids, so this maps one onto the other in both directions. Shared by web and
// mobile so the two can't drift.

type Db = AbstractPowerSyncDatabase

// What a lot without a location shows as.
export const NO_PLACE = "No place"

export type PantryProductRow = {
  id: string
  name: string
  brand_name: string | null
  barcode: string | null
  is_non_food: number | null
  shelf_life_days: number | null
  opened_shelf_life_days: number | null
  created_at: string | null
}
export const PANTRY_PRODUCTS_QUERY = `
  SELECT p.id, p.name, b.name AS brand_name, p.barcode, p.is_non_food, p.shelf_life_days,
    p.opened_shelf_life_days, p.created_at
  FROM product p LEFT JOIN brand b ON b.id = p.brand_id
  ORDER BY lower(p.name)`

// A unit as the design names it: its abbreviation ("g", "cup") or, for
// "each" and a product's own units, its name ("jar").
export type UnitWord = { id: string; word: string; productId: string | null }
export const UNIT_WORDS_QUERY = `
  SELECT id, CASE WHEN category = 'count' THEN name ELSE coalesce(nullif(abbreviation, ''), name) END
    AS word, product_id AS productId
  FROM unit ORDER BY product_id IS NULL, category, lower(name)`

// The words a product can be counted in: its own units, then the standard ones.
export function unitWordsFor(units: UnitWord[], productId: string | null): UnitWord[] {
  return units.filter((u) => u.productId === null || (productId && u.productId === productId))
}

export type PantryLotData = {
  id: string
  quantity: number
  unit: string
  place: string
  expiresOn: string | null
}
export type PantryItemData = {
  id: string
  name: string
  brand: string | null
  tags: string[]
  isNonFood: boolean
  lots: PantryLotData[]
  usual?: { unit: string; place: string }
  shelfLifeDays: number | null
  addedAt: string | null
}

// Every product, with the lots that still have some left. `lots` is the output
// of withAmountLeft.
export function pantryItems(
  products: PantryProductRow[],
  lots: { row: InventoryListRow; amount: AmountLeft }[],
  tagsOf: Map<string, Tag[]>,
): PantryItemData[] {
  const byProduct = new Map<string, { row: InventoryListRow; amount: AmountLeft }[]>()
  for (const lot of lots) {
    byProduct.set(lot.row.product_id, [...(byProduct.get(lot.row.product_id) ?? []), lot])
  }
  return products.map((p) => {
    const all = byProduct.get(p.id) ?? []
    // The newest purchase is what the add form fills in.
    const newest = [...all].sort((a, b) =>
      (b.row.created_at ?? "").localeCompare(a.row.created_at ?? ""),
    )[0]
    return {
      id: p.id,
      name: p.name,
      brand: p.brand_name,
      tags: (tagsOf.get(p.id) ?? []).map((t) => t.name),
      isNonFood: Boolean(p.is_non_food),
      lots: all.filter((lot) => !lot.amount.finished).map(toLot),
      usual: newest
        ? { unit: wordOf(newest.row), place: newest.row.location_name ?? NO_PLACE }
        : undefined,
      shelfLifeDays: p.shelf_life_days,
      addedAt: p.created_at,
    }
  })
}

// Matches UNIT_WORDS_QUERY: "each" by name, everything else by abbreviation.
const wordOf = (row: InventoryListRow) =>
  row.unit_category === "count" ? "each" : (row.unit_abbrev ?? "")

const toLot = ({ row, amount }: { row: InventoryListRow; amount: AmountLeft }): PantryLotData => ({
  id: row.id,
  quantity: roundAmount(amount.left),
  unit: wordOf(row),
  place: row.location_name ?? NO_PLACE,
  expiresOn: row.expires_at?.slice(0, 10) ?? null,
})

// ---------------------------------------------------------------------------
// Writes. Each resolves with a problem to show, or what Undo needs.

const newId = async (db: Pick<Db, "get">) =>
  (await db.get<{ id: string }>("SELECT uuid() AS id")).id

// The location with this name, made if the household doesn't have it yet.
// NO_PLACE (or blank) is no location.
export async function locationIdFor(db: Db, place: string): Promise<string> {
  const name = place.trim()
  if (!name || name === NO_PLACE) return ""
  const found = await db.getOptional<{ id: string }>(
    "SELECT id FROM location WHERE lower(name) = lower(?)",
    [name],
  )
  if (found) return found.id
  const id = await newId(db)
  await addLocation(db, () => id, name)
  return id
}

export type NewStockData = {
  // The product it's more of, or null for a new one.
  itemId: string | null
  name: string
  brand: string
  tags: string[]
  quantity: number
  unitId: string
  place: string
  expiresOn: string | null
}

export type Added = { inventoryId: string; productId: string; newProduct: boolean }

// Adds a purchase, and the product too when it's new.
export async function addStock(
  db: Db,
  stock: NewStockData,
  userId: string,
): Promise<{ problem: string } | Added> {
  let productId = stock.itemId
  const newProduct = !productId
  if (!productId) {
    productId = await newId(db)
    const problem = await saveProduct(
      db,
      { ...toProductForm(), name: stock.name, tags: stock.tags },
      { id: productId, isNew: true },
    )
    if (problem) return { problem }
    if (stock.brand.trim()) {
      const brandId = await newId(db)
      await saveBrand(db, () => brandId, productId, stock.brand)
    }
  }
  const inventoryId = await newId(db)
  const problem = await saveInventory(
    db,
    {
      ...toInventoryForm(),
      productId,
      qty: String(stock.quantity),
      unitId: stock.unitId,
      locationId: await locationIdFor(db, stock.place),
      purchasedAt: todayInput(),
      expiresAt: stock.expiresOn ?? "",
    },
    { isNew: true, id: inventoryId, userId },
  )
  if (problem) return { problem }
  return { inventoryId, productId, newProduct }
}

// Undoes addStock.
export async function undoAddStock(db: Db, added: Added) {
  await deleteInventory(db, added.inventoryId)
  if (added.newProduct) await deleteProduct(db, added.productId)
}

// Logs some of a lot as used. Resolves with the entry's id, for Undo.
export async function logUse(
  db: Db,
  lot: Pick<InventoryListRow, "id" | "unit_id">,
  quantity: number,
): Promise<string> {
  const id = await newId(db)
  const now = new Date().toISOString()
  await db.execute(
    `INSERT INTO inventory_event (id, inventory_id, kind, qty, unit_id, occurred_at, created_at, updated_at)
     VALUES (?, ?, 'used', ?, ?, ?, ?, ?)`,
    [id, lot.id, String(quantity), lot.unit_id, now, now, now],
  )
  return id
}

// Corrects one purchase: how much is left, where it is, its date.
export async function editLot(
  db: Db,
  row: InventoryListRow,
  left: number,
  lot: { quantity: number; place: string; expiresOn: string | null },
): Promise<string | null> {
  const locationId = await locationIdFor(db, lot.place)
  const expiresAt = lot.expiresOn ?? ""
  const form = toInventoryForm(row)
  if (locationId !== (row.location_id ?? "") || expiresAt !== form.expiresAt) {
    const problem = await saveInventory(
      db,
      { ...form, locationId, expiresAt },
      {
        isNew: false,
        id: row.id,
        previousOpenedAt: row.opened_at,
        previousLocationId: row.location_id,
      },
    )
    if (problem) return problem
  }
  if (Math.abs(lot.quantity - left) > 1e-6) {
    return correctAmountLeft(db, row, left, String(lot.quantity))
  }
  return null
}

// Deletes a product. The server keeps it as deleted, and recipes and meal plans
// that used it keep its name.
export async function deleteProduct(db: Db, id: string) {
  await db.execute("DELETE FROM product WHERE id = ?", [id])
}

// ---------------------------------------------------------------------------
// Editing the product itself

// One of the product's own units and what it's worth: "jar" = "400" "g".
export type UnitRowData = { id: string; name: string; amount: string; unit: string }

export type ProductDraftData = {
  name: string
  brand: string
  tags: string[]
  isNonFood: boolean
  units: UnitRowData[]
  shelfLifeDays: string
  openedShelfLifeDays: string
  basis: NutritionBasis
  unitName?: string
  servingSize: string
  // camelCase nutrient names ("caloriesKcal") to what was typed.
  nutrients: Record<string, string>
}

export type ConversionRowData = {
  id: string
  amount: number
  from_id: string
  from_name: string
  to_id: string
  to_name: string
}
// A product's conversions, its own unit first: "1 jar = 400 g".
export const PRODUCT_CONVERSIONS_QUERY = `
  SELECT c.id, c.amount, f.id AS from_id, coalesce(nullif(f.abbreviation, ''), f.name) AS from_name,
    t.id AS to_id, coalesce(nullif(t.abbreviation, ''), t.name) AS to_name
  FROM product_conversion c
  JOIN unit f ON f.id = c.from_unit_id
  JOIN unit t ON t.id = c.to_unit_id
  WHERE c.product_id = ?
  ORDER BY lower(f.name), lower(t.name)`

const snake = (camel: string) => camel.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)
const camel = (snakeName: string) =>
  snakeName.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase())

// The draft the edit form starts from.
export function toProductDraft(
  item: Pick<PantryProductRow, "name" | "brand_name">,
  row: ProductRow | undefined,
  tags: string[],
  conversions: ConversionRowData[],
  unitName?: string,
): ProductDraftData {
  const form = toProductForm(row, tags)
  const nutrients: Record<string, string> = {}
  for (const [column, value] of Object.entries(form.amounts)) {
    if (column !== "serving_size") nutrients[camel(column)] = value
  }
  return {
    name: item.name,
    brand: item.brand_name ?? "",
    tags,
    isNonFood: form.isNonFood,
    units: conversions.map((c) => ({
      id: c.id,
      name: c.from_name,
      amount: String(c.amount),
      unit: c.to_name,
    })),
    shelfLifeDays: form.shelfLifeDays,
    openedShelfLifeDays: form.openedShelfLifeDays,
    basis: form.basis ?? "g",
    unitName,
    servingSize: form.amounts.serving_size,
    nutrients,
  }
}

// Saves the edit form: the product's details, brand and tags, and its units.
// A unit row that's new or changed becomes a conversion (making the named unit
// if it has to); a row that's gone loses its conversion.
export async function saveProductDraft(
  db: Db,
  id: string,
  row: ProductRow | undefined,
  draft: ProductDraftData,
  conversions: ConversionRowData[],
  units: UnitWord[],
): Promise<string | null> {
  const own = unitWordsFor(units, id)
  const wordId = (word: string) =>
    own.find((u) => u.word.toLowerCase() === word.trim().toLowerCase())?.id
  const amounts = { ...toProductForm(row).amounts }
  for (const [key, value] of Object.entries(draft.nutrients)) {
    amounts[snake(key) as AmountColumn] = value
  }
  amounts.serving_size = draft.servingSize
  const problem = await saveProduct(
    db,
    {
      ...toProductForm(row),
      name: draft.name,
      isNonFood: draft.isNonFood,
      basis: draft.basis,
      basisUnitId: draft.basis === "unit" ? (wordId(draft.unitName ?? "") ?? null) : null,
      amounts,
      shelfLifeDays: draft.shelfLifeDays,
      openedShelfLifeDays: draft.openedShelfLifeDays,
      tags: draft.tags,
    },
    { id, isNew: false },
  )
  if (problem) return problem
  const brandId = await newId(db)
  await saveBrand(db, () => brandId, id, draft.brand)

  const rows = draft.units.filter((r) => r.name.trim() && r.amount.trim())
  for (const old of conversions) {
    const kept = rows.find((r) => r.id === old.id)
    const same =
      kept &&
      kept.name.trim().toLowerCase() === old.from_name.toLowerCase() &&
      Number(kept.amount) === old.amount &&
      kept.unit.trim().toLowerCase() === old.to_name.toLowerCase()
    if (!same) await deleteConversion(db, old.id)
  }
  for (const r of rows) {
    const old = conversions.find((c) => c.id === r.id)
    if (
      old &&
      r.name.trim().toLowerCase() === old.from_name.toLowerCase() &&
      Number(r.amount) === old.amount &&
      r.unit.trim().toLowerCase() === old.to_name.toLowerCase()
    ) {
      continue
    }
    let fromId = wordId(r.name)
    if (!fromId) {
      const madeId = await newId(db)
      const made = await addNamedUnit(db, () => madeId, id, r.name)
      if (made) return made
      fromId = madeId
    }
    const toId = wordId(r.unit)
    if (!toId) return `"${r.unit}" isn't a unit we know.`
    const amount = Number(r.amount.replace(",", "."))
    const conversionId = await newId(db)
    const saved = await saveConversion(db, () => conversionId, {
      productId: id,
      fromUnitId: fromId,
      amount,
      toUnitId: toId,
    })
    if (saved) return saved
  }
  return null
}

// ---------------------------------------------------------------------------
// The product page

// Everything that happened to the product's purchases, newest first.
export type ProductHistoryRow = {
  id: string
  kind: "used" | "wasted" | "adjusted" | "moved" | "opened"
  qty: string | null
  unit_word: string | null
  reason: string | null
  location_name: string | null
  occurred_at: string
}
export const PRODUCT_HISTORY_QUERY = `
  SELECT e.id, e.kind, e.qty, coalesce(nullif(u.abbreviation, ''), u.name) AS unit_word, e.reason,
    l.name AS location_name, e.occurred_at
  FROM inventory_event e
  JOIN inventory i ON i.id = e.inventory_id
  LEFT JOIN unit u ON u.id = e.unit_id
  LEFT JOIN location l ON l.id = e.location_id
  WHERE i.product_id = ?
  ORDER BY e.occurred_at DESC, e.created_at DESC
  LIMIT 50`

// Recipes that use the product (`makes` 0) or make it (`makes` 1).
export type ProductRecipeRow = {
  id: string
  title: string
  makes: number
  amount: number | null
  unit_word: string | null
  servings: number | null
}
export const PRODUCT_RECIPES_QUERY = `
  SELECT r.id, r.title, 0 AS makes, ri.amount,
    coalesce(nullif(u.abbreviation, ''), u.name, ri.unit_text) AS unit_word, r.servings
  FROM recipe_ingredient ri JOIN recipe r ON r.id = ri.recipe_id
  LEFT JOIN unit u ON u.id = ri.unit_id
  WHERE ri.product_id = ?1
  UNION ALL
  SELECT r.id, r.title, 1 AS makes, r.yield_amount,
    coalesce(nullif(u.abbreviation, ''), u.name) AS unit_word, r.servings
  FROM recipe r LEFT JOIN unit u ON u.id = r.yield_unit_id
  WHERE r.yields_product_id = ?1
  ORDER BY 3, 2`

// Meal plan entries from today on that plan the product, or a recipe using it.
export type ProductPlanRow = {
  id: string
  kind: "recipe" | "product"
  name: string
  date: string
  slot_name: string | null
  amount: number | null
  unit_word: string | null
}
export const PRODUCT_PLAN_QUERY = `
  SELECT e.id, CASE WHEN e.product_id = ?1 THEN 'product' ELSE 'recipe' END AS kind,
    coalesce(r.title, e.name) AS name, e.date, coalesce(s.name, e.slot_name) AS slot_name,
    CASE WHEN e.product_id = ?1 THEN e.amount END AS amount,
    CASE WHEN e.product_id = ?1 THEN coalesce(nullif(u.abbreviation, ''), u.name, e.unit_name) END AS unit_word
  FROM meal_plan_entry e
  LEFT JOIN recipe r ON r.id = e.recipe_id
  LEFT JOIN meal_slot s ON s.id = e.slot_id
  LEFT JOIN unit u ON u.id = e.unit_id
  WHERE e.date >= ?2 AND (e.product_id = ?1
    OR e.recipe_id IN (SELECT recipe_id FROM recipe_ingredient WHERE product_id = ?1))
  ORDER BY e.date, e.position
  LIMIT 20`
