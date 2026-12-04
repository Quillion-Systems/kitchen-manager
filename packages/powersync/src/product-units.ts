import type { AbstractPowerSyncDatabase } from "@powersync/common"

// Brand + unit conversions for one product, shared by the web and mobile dialogs.

export const BRANDS_QUERY = "SELECT id, name FROM brand ORDER BY lower(name)"

export const PRODUCT_BRAND_QUERY =
  "SELECT b.name FROM product p JOIN brand b ON b.id = p.brand_id WHERE p.id = ?"

export type UnitOption = { id: string; name: string; abbreviation: string; category: string }
export const UNITS_QUERY =
  "SELECT id, name, abbreviation, category FROM unit ORDER BY category, name"

export type ConversionRow = { id: string; amount: number; from_name: string; to_abbrev: string }
export const CONVERSIONS_QUERY = `
  SELECT c.id, c.amount, f.name AS from_name, t.abbreviation AS to_abbrev
  FROM product_conversion c
  JOIN unit f ON f.id = c.from_unit_id
  JOIN unit t ON t.id = c.to_unit_id
  WHERE c.product_id = ?
  ORDER BY f.name`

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

// Set what one `fromUnitId` of the product holds, replacing any earlier answer.
export async function saveConversion(
  db: AbstractPowerSyncDatabase,
  newId: () => string,
  conversion: { productId: string; fromUnitId: string; amount: number; toUnitId: string },
) {
  const { productId, fromUnitId, amount, toUnitId } = conversion
  const now = new Date().toISOString()
  await db.writeTransaction(async (tx) => {
    await tx.execute("DELETE FROM product_conversion WHERE product_id = ? AND from_unit_id = ?", [
      productId,
      fromUnitId,
    ])
    await tx.execute(
      `INSERT INTO product_conversion
        (id, product_id, from_unit_id, amount, to_unit_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [newId(), productId, fromUnitId, amount, toUnitId, now, now],
    )
  })
}

export const deleteConversion = (db: AbstractPowerSyncDatabase, id: string) =>
  db.execute("DELETE FROM product_conversion WHERE id = ?", [id])
