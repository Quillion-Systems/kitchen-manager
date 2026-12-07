import type { AbstractPowerSyncDatabase } from "@powersync/common"

// Brand, named units, and the conversion table for one product, shared by the
// web and mobile dialogs. Plus the converter that chains conversions.

export const BRANDS_QUERY = "SELECT id, name FROM brand ORDER BY lower(name)"

export const PRODUCT_BRAND_QUERY =
  "SELECT b.name FROM product p JOIN brand b ON b.id = p.brand_id WHERE p.id = ?"

export type UnitOption = { id: string; name: string; abbreviation: string; category: string }

// Standard units only (g, ml, cup, each, …).
export const UNITS_QUERY =
  "SELECT id, name, abbreviation, category FROM unit WHERE product_id IS NULL ORDER BY category, name"

// A product's named units ("bottle", "big bag").
export const NAMED_UNITS_QUERY =
  "SELECT id, name, abbreviation, category FROM unit WHERE product_id = ? ORDER BY lower(name)"

// What an item of this product can be counted in: its named units first, then
// the standard units.
export const UNITS_FOR_PRODUCT_QUERY = `
  SELECT id, name, abbreviation, category FROM unit
  WHERE product_id IS NULL OR product_id = ?
  ORDER BY product_id IS NULL, category, lower(name)`

export type ConversionRow = { id: string; amount: number; from_name: string; to_name: string }
export const CONVERSIONS_QUERY = `
  SELECT c.id, c.amount, f.abbreviation AS from_name, t.abbreviation AS to_name
  FROM product_conversion c
  JOIN unit f ON f.id = c.from_unit_id
  JOIN unit t ON t.id = c.to_unit_id
  WHERE c.product_id = ?
  ORDER BY lower(f.abbreviation), lower(t.abbreviation)`

// The units that can go on the other side of a conversion from `otherId`:
// everything but itself, and not a standard unit in the same category (those
// already convert). With nothing picked yet, every unit.
export function conversionPartners(units: UnitOption[], otherId: string | null): UnitOption[] {
  const other = units.find((u) => u.id === otherId)
  if (!other) return units
  return units.filter(
    (u) =>
      u.id !== other.id &&
      (u.category === "product" || other.category === "product" || u.category !== other.category),
  )
}

// Link the product to the brand with this name, creating it if needed. A blank
// name clears the brand.
export async function saveBrand(
  db: AbstractPowerSyncDatabase,
  newId: () => string,
  productId: string,
  brandName: string,
) {
  const name = brandName.trim()
  const now = new Date().toISOString()
  await db.writeTransaction(async (tx) => {
    let brandId: string | null = null
    if (name) {
      const existing = await tx.getOptional<{ id: string }>(
        "SELECT id FROM brand WHERE lower(name) = lower(?)",
        [name],
      )
      brandId = existing?.id ?? newId()
      if (!existing) {
        await tx.execute(
          "INSERT INTO brand (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)",
          [brandId, name, now, now],
        )
      }
    }
    await tx.execute("UPDATE product SET brand_id = ?, updated_at = ? WHERE id = ?", [
      brandId,
      now,
      productId,
    ])
  })
}

// ---------------------------------------------------------------------------
// Named units

// Add a named unit to the product. Returns a message to show, or null once saved.
export async function addNamedUnit(
  db: AbstractPowerSyncDatabase,
  newId: () => string,
  productId: string,
  rawName: string,
): Promise<string | null> {
  const name = rawName.trim()
  if (!name) return "Name is required."
  if (name.length > 50) return "Name must be 50 characters or fewer."
  // Local SQLite doesn't enforce the server's unique name per product; without
  // this a duplicate would save locally, then vanish when the upload is rejected.
  const existing = await db.getOptional(
    "SELECT id FROM unit WHERE (product_id = ? OR product_id IS NULL) AND (lower(name) = lower(?) OR lower(abbreviation) = lower(?))",
    [productId, name, name],
  )
  if (existing) return `There's already a unit called "${name}".`
  const now = new Date().toISOString()
  await db.execute(
    `INSERT INTO unit (id, name, abbreviation, category, to_base_factor, product_id, created_at, updated_at)
     VALUES (?, ?, ?, 'product', '1', ?, ?, ?)`,
    [newId(), name, name, productId, now, now],
  )
  return null
}

// Delete a named unit and its conversions. Refused while inventory, its
// history, or the product's nutrition facts use it.
export async function deleteNamedUnit(
  db: AbstractPowerSyncDatabase,
  id: string,
): Promise<string | null> {
  const used = await db.get<{ n: number }>(
    "SELECT count(*) AS n FROM inventory WHERE unit_id = ?",
    [id],
  )
  if (used.n > 0) {
    return `${used.n} inventory ${used.n === 1 ? "item uses" : "items use"} this unit. Change ${used.n === 1 ? "it" : "them"} first.`
  }
  const logged = await db.get<{ n: number }>(
    "SELECT count(*) AS n FROM inventory_event WHERE unit_id = ?",
    [id],
  )
  if (logged.n > 0) {
    return `${logged.n} inventory history ${logged.n === 1 ? "entry uses" : "entries use"} this unit.`
  }
  const nutrition = await db.getOptional("SELECT id FROM product WHERE nutrition_unit_id = ?", [id])
  if (nutrition) return "Nutrition facts are per this unit. Change that first."
  await db.writeTransaction(async (tx) => {
    await tx.execute("DELETE FROM product_conversion WHERE from_unit_id = ? OR to_unit_id = ?", [
      id,
      id,
    ])
    await tx.execute("DELETE FROM unit WHERE id = ? AND product_id IS NOT NULL", [id])
  })
  return null
}

// ---------------------------------------------------------------------------
// Conversions

// Save "1 from = amount to" for the product, replacing any earlier row between
// the same two units (in either direction). Returns a message, or null once saved.
export async function saveConversion(
  db: AbstractPowerSyncDatabase,
  newId: () => string,
  conversion: { productId: string; fromUnitId: string; amount: number; toUnitId: string },
): Promise<string | null> {
  const { productId, fromUnitId, amount, toUnitId } = conversion
  if (!(amount > 0) || !Number.isFinite(amount)) return "Amount must be more than zero."
  if (fromUnitId === toUnitId) return "Choose two different units."
  const units = await db.getAll<{ category: string; product_id: string | null }>(
    "SELECT category, product_id FROM unit WHERE id IN (?, ?)",
    [fromUnitId, toUnitId],
  )
  const [a, b] = units
  if (!a || !b) return "Choose two units."
  if (!a.product_id && !b.product_id && a.category === b.category) {
    return "Those units already convert to each other."
  }
  const now = new Date().toISOString()
  await db.writeTransaction(async (tx) => {
    await tx.execute(
      `DELETE FROM product_conversion WHERE product_id = ?
       AND ((from_unit_id = ? AND to_unit_id = ?) OR (from_unit_id = ? AND to_unit_id = ?))`,
      [productId, fromUnitId, toUnitId, toUnitId, fromUnitId],
    )
    await tx.execute(
      `INSERT INTO product_conversion
        (id, product_id, from_unit_id, amount, to_unit_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [newId(), productId, fromUnitId, amount, toUnitId, now, now],
    )
  })
  return null
}

export const deleteConversion = (db: AbstractPowerSyncDatabase, id: string) =>
  db.execute("DELETE FROM product_conversion WHERE id = ?", [id])

// ---------------------------------------------------------------------------
// Converting between units, chaining through the product's conversions.

export type GraphUnit = {
  id: string
  abbreviation: string
  category: string
  to_base_factor: string | number
  product_id: string | null
}
export type GraphConversion = {
  product_id: string
  from_unit_id: string
  amount: number
  to_unit_id: string
}

export const GRAPH_UNITS_QUERY =
  "SELECT id, abbreviation, category, to_base_factor, product_id FROM unit"
export const GRAPH_CONVERSIONS_QUERY =
  "SELECT product_id, from_unit_id, amount, to_unit_id FROM product_conversion"

type Edge = { to: string; factor: number }

// Converts amounts of one product between any units its conversions connect.
// Standard units in a category connect through a hidden "category" node using
// their to_base_factor (1 kg → 1000 g base); each conversion row connects its
// two units both ways. A search finds the shortest chain, e.g. case → bottle →
// mL → L.
export function makeConverter(
  units: GraphUnit[],
  conversions: GraphConversion[],
  productId: string,
) {
  const byId = new Map(units.map((u) => [u.id, u]))
  const edges = new Map<string, Edge[]>()
  const link = (from: string, to: string, factor: number) => {
    if (!(factor > 0) || !Number.isFinite(factor)) return
    edges.set(from, [...(edges.get(from) ?? []), { to, factor }])
    edges.set(to, [...(edges.get(to) ?? []), { to: from, factor: 1 / factor }])
  }
  for (const u of units) {
    if (u.product_id === null && u.category !== "product") {
      link(u.id, `category:${u.category}`, Number(u.to_base_factor))
    }
  }
  for (const c of conversions) {
    if (c.product_id === productId) link(c.from_unit_id, c.to_unit_id, c.amount)
  }

  // Breadth-first from `fromId`; `stop` picks the node to end on.
  function search(fromId: string, stop: (id: string) => boolean) {
    const seen = new Map<string, number>([[fromId, 1]])
    const queue = [fromId]
    for (let i = 0; i < queue.length; i++) {
      const node = queue[i] as string
      const factor = seen.get(node) as number
      if (stop(node)) return { unitId: node, factor }
      for (const edge of edges.get(node) ?? []) {
        if (seen.has(edge.to)) continue
        seen.set(edge.to, factor * edge.factor)
        queue.push(edge.to)
      }
    }
    return null
  }

  return {
    // How many `toId` are in `qty` `fromId`, or null if nothing connects them.
    convert(qty: number, fromId: string, toId: string): number | null {
      const found = search(fromId, (id) => id === toId)
      return found ? qty * found.factor : null
    },
    // The amount in the nearest standard unit, for showing a named unit
    // ("2 bottle" → 600 mL). Null for standard units or when nothing connects.
    inStandardUnit(qty: number, fromId: string): { amount: number; abbreviation: string } | null {
      if (byId.get(fromId)?.product_id === null) return null
      const found = search(fromId, (id) => {
        const u = byId.get(id)
        return Boolean(u && u.product_id === null && u.category !== "product")
      })
      const unit = found && byId.get(found.unitId)
      if (!found || !unit) return null
      return metricSize(qty * found.factor, unit)
    },
  }
}

// Metric amounts read best in whichever of g/kg or mL/L keeps them between 1
// and 1000: 800 g rather than 0.8 kg, 8.52 L rather than 8520 mL. Other units
// are left as they are.
const METRIC: Record<string, [small: string, large: string]> = {
  g: ["g", "kg"],
  kg: ["g", "kg"],
  mL: ["mL", "L"],
  L: ["mL", "L"],
}
function metricSize(amount: number, unit: GraphUnit): { amount: number; abbreviation: string } {
  const pair = METRIC[unit.abbreviation]
  if (!pair) return { amount, abbreviation: unit.abbreviation }
  const base = amount * Number(unit.to_base_factor)
  return Math.abs(base) >= 1000
    ? { amount: base / 1000, abbreviation: pair[1] }
    : { amount: base, abbreviation: pair[0] }
}

// Rounds a converted amount for display: whole numbers from 100 up, otherwise
// up to two decimals.
export function roundAmount(amount: number): number {
  return Math.abs(amount) >= 100 ? Math.round(amount) : Math.round(amount * 100) / 100
}
