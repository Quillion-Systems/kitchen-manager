import type { AbstractPowerSyncDatabase } from "@powersync/common"
import { addEvent } from "./events"

// Inventory list, form, and local writes, shared by the web and mobile screens
// so the two can't drift. Only the rendering differs.

export type InventoryListRow = {
  id: string
  product_id: string
  qty: string
  unit_id: string
  location_id: string | null
  expires_at: string | null
  purchased_at: string | null
  opened_at: string | null
  price: string | null
  notes: string | null
  created_at: string | null
  product_name: string | null
  unit_abbrev: string | null
  unit_category: string | null
  location_name: string | null
  shelf_life_days: number | null
  opened_shelf_life_days: number | null
}

export const INVENTORY_LIST_QUERY = `
  SELECT
    inv.id, inv.product_id, inv.qty, inv.unit_id, inv.location_id, inv.expires_at,
    inv.purchased_at, inv.opened_at, inv.price, inv.notes, inv.created_at,
    p.name AS product_name,
    p.shelf_life_days,
    p.opened_shelf_life_days,
    u.abbreviation AS unit_abbrev,
    u.category AS unit_category,
    l.name AS location_name
  FROM inventory inv
  LEFT JOIN product p ON inv.product_id = p.id
  LEFT JOIN unit u ON inv.unit_id = u.id
  LEFT JOIN location l ON inv.location_id = l.id`

// ---------------------------------------------------------------------------
// Dates. Everything here works in whole days. Dates picked in the UI are stored
// as midnight UTC of that calendar date, so a stored timestamp's first 10
// characters are the date the user meant. "Today" is the user's local date.

const DAY_MS = 86_400_000

// Days since 1970-01-01 for a "YYYY-MM-DD…" string.
const dayNumber = (isoOrDate: string) => Math.floor(Date.parse(isoOrDate.slice(0, 10)) / DAY_MS)

export function todayInput(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

const DATE_INPUT = /^\d{4}-\d{2}-\d{2}$/

// "YYYY-MM-DD" → stored ISO timestamp, or null for blank. Throws FormError for
// anything that isn't a real calendar date.
function dateInputToIso(input: string, label: string): string | null {
  const text = input.trim()
  if (!text) return null
  const iso = `${text}T00:00:00.000Z`
  if (!DATE_INPUT.test(text) || new Date(iso).toISOString() !== iso) {
    throw new FormError(`${label} must be a date like ${todayInput()}.`)
  }
  return iso
}

const isoToDateInput = (iso: string | null) => (iso ? iso.slice(0, 10) : "")

// The day an item expires, as a day number, or null when nothing says. The
// printed date wins; otherwise the earlier of purchase + shelf life and
// opened + shelf life once opened, using the product's defaults.
export function expiryDay(row: InventoryListRow): number | null {
  if (row.expires_at) return dayNumber(row.expires_at)
  const candidates: number[] = []
  const purchased = row.purchased_at ?? row.created_at
  if (purchased && row.shelf_life_days) {
    candidates.push(dayNumber(purchased) + row.shelf_life_days)
  }
  if (row.opened_at && row.opened_shelf_life_days) {
    candidates.push(dayNumber(row.opened_at) + row.opened_shelf_life_days)
  }
  return candidates.length ? Math.min(...candidates) : null
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`

// "Expires in 3 days" when an expiry is known, otherwise "Purchased 4 days ago".
export function freshnessLabel(row: InventoryListRow, now = new Date()): string {
  const today = dayNumber(todayInput(now))
  const expiry = expiryDay(row)
  if (expiry !== null) {
    const days = expiry - today
    if (days > 1) return `Expires in ${plural(days, "day")}`
    if (days === 1) return "Expires tomorrow"
    if (days === 0) return "Expires today"
    if (days === -1) return "Expired yesterday"
    return `Expired ${plural(-days, "day")} ago`
  }
  const purchased = row.purchased_at ?? row.created_at
  if (!purchased) return ""
  const days = today - dayNumber(purchased)
  if (days <= 0) return "Purchased today"
  if (days === 1) return "Purchased yesterday"
  return `Purchased ${plural(days, "day")} ago`
}

// "Opened 3 days ago", or null if it hasn't been opened.
export function openedLabel(row: InventoryListRow, now = new Date()): string | null {
  if (!row.opened_at) return null
  const days = dayNumber(todayInput(now)) - dayNumber(row.opened_at)
  if (days <= 0) return "Opened today"
  if (days === 1) return "Opened yesterday"
  return `Opened ${plural(days, "day")} ago`
}

// Soonest expiry first; items with no known expiry last, oldest first.
export function sortInventory(rows: InventoryListRow[]): InventoryListRow[] {
  const key = (row: InventoryListRow) => expiryDay(row) ?? Number.POSITIVE_INFINITY
  const added = (row: InventoryListRow) => row.purchased_at ?? row.created_at ?? ""
  return [...rows].sort((a, b) => key(a) - key(b) || added(a).localeCompare(added(b)))
}

// SQLite stores qty and price as text (Postgres numeric precision on the sync
// wire). Round-trip through Number to drop trailing zeros like "500.0000" → 500.
export function formatQty(raw: string): number {
  const n = Number(raw)
  return Number.isFinite(n) ? n : 0
}

// ---------------------------------------------------------------------------
// The add/edit form.

export type InventoryForm = {
  productId: string
  qty: string
  unitId: string
  locationId: string // "" = no location
  opened: boolean
  purchasedAt: string // YYYY-MM-DD
  expiresAt: string // YYYY-MM-DD or ""
  price: string
  notes: string
}

export function toInventoryForm(row?: InventoryListRow): InventoryForm {
  return {
    productId: row?.product_id ?? "",
    qty: row ? String(formatQty(row.qty)) : "",
    unitId: row?.unit_id ?? "",
    locationId: row?.location_id ?? "",
    opened: Boolean(row?.opened_at),
    purchasedAt: isoToDateInput(row?.purchased_at ?? row?.created_at ?? null) || todayInput(),
    expiresAt: isoToDateInput(row?.expires_at ?? null),
    price: row?.price ? String(Number(row.price)) : "",
    notes: row?.notes ?? "",
  }
}

class FormError extends Error {}

// Decimal comma allowed (some phone keypads produce one); at most two decimals,
// so "1,000" is rejected rather than read as 1.
const MONEY_PATTERN = /^(\d+([.,]\d{0,2})?|[.,]\d{1,2})$/
const QTY_PATTERN = /^(\d+([.,]\d*)?|[.,]\d+)$/

// Write the form to local SQLite: an insert for a new item, an update for an
// existing one. Returns a message to show the user, or null once saved.
//
// `opened` is a checkbox; `previousOpenedAt` keeps the original date when an
// already-opened item is saved again, so editing doesn't restart the clock.
export async function saveInventory(
  db: AbstractPowerSyncDatabase,
  form: InventoryForm,
  target:
    | { isNew: true; id: string; userId: string }
    | {
        isNew: false
        id: string
        previousOpenedAt: string | null
        previousLocationId: string | null
      },
): Promise<string | null> {
  if (!form.productId) return "Choose a product."
  if (!form.unitId) return "Choose a unit."
  const qtyText = form.qty.trim()
  const qty = Number(qtyText.replace(",", "."))
  if (!QTY_PATTERN.test(qtyText) || !(qty > 0)) return "Quantity must be more than zero."

  const priceText = form.price.trim()
  if (priceText && !MONEY_PATTERN.test(priceText)) {
    return "Price must be a number with at most two decimals."
  }
  const price = priceText ? Number(priceText.replace(",", ".")).toFixed(2) : null

  let purchasedAt: string | null
  let expiresAt: string | null
  try {
    purchasedAt = dateInputToIso(form.purchasedAt, "Purchased")
    expiresAt = dateInputToIso(form.expiresAt, "Expires")
  } catch (err) {
    if (err instanceof FormError) return err.message
    throw err
  }
  if (!purchasedAt) return "Purchased date is required."

  const now = new Date().toISOString()
  const previousOpenedAt = target.isNew ? null : target.previousOpenedAt
  const values = {
    qty: String(qty),
    unit_id: form.unitId,
    location_id: form.locationId || null,
    purchased_at: purchasedAt,
    expires_at: expiresAt,
    // Ticked when adding (produce): opened since purchase. Ticked later on an
    // existing item: opened now. Already opened: keep the original date.
    opened_at: form.opened ? (previousOpenedAt ?? (target.isNew ? purchasedAt : now)) : null,
    price,
    notes: form.notes.trim() || null,
    updated_at: now,
  }

  if (target.isNew) {
    const row = {
      id: target.id,
      product_id: form.productId,
      ...values,
      added_by_user_id: target.userId,
      created_at: now,
    }
    const columns = Object.keys(row)
    await db.execute(
      `INSERT INTO inventory (${columns.join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`,
      Object.values(row),
    )
  } else {
    const assignments = Object.keys(values).map((column) => `${column} = ?`)
    // A new location or opening it goes in the item's history too.
    await db.writeTransaction(async (tx) => {
      await tx.execute(`UPDATE inventory SET ${assignments.join(", ")} WHERE id = ?`, [
        ...Object.values(values),
        target.id,
      ])
      if (values.location_id !== target.previousLocationId) {
        await addEvent(tx, target.id, { kind: "moved", location_id: values.location_id })
      }
      if (values.opened_at && !previousOpenedAt) {
        await addEvent(tx, target.id, { kind: "opened" })
      }
    })
  }
  return null
}

export const markOpened = (db: AbstractPowerSyncDatabase, id: string) => {
  const now = new Date().toISOString()
  return db.writeTransaction(async (tx) => {
    await tx.execute("UPDATE inventory SET opened_at = ?, updated_at = ? WHERE id = ?", [
      now,
      now,
      id,
    ])
    await addEvent(tx, id, { kind: "opened", occurred_at: now })
  })
}

// For an item added by mistake. (A used-up item isn't deleted: it drops off
// the list with its history kept.) The server removes the history too; doing
// it here as well clears it from this device straight away.
export const deleteInventory = (db: AbstractPowerSyncDatabase, id: string) =>
  db.writeTransaction(async (tx) => {
    await tx.execute("DELETE FROM inventory_event WHERE inventory_id = ?", [id])
    await tx.execute("DELETE FROM inventory WHERE id = ?", [id])
  })

// The location and opened state from the last time this product was added, to
// prefill the add form. Produce marked opened once comes up opened again.
export async function lastDetailsForProduct(
  db: AbstractPowerSyncDatabase,
  productId: string,
): Promise<{ locationId: string; opened: boolean } | null> {
  // Only "opened when added" (opened_at = purchased_at, see saveInventory)
  // carries over: a jar opened weeks later doesn't mean the next one starts opened.
  const row = await db.getOptional<{ location_id: string | null; opened_on_add: number | null }>(
    `SELECT location_id, opened_at = purchased_at AS opened_on_add FROM inventory
     WHERE product_id = ? ORDER BY created_at DESC LIMIT 1`,
    [productId],
  )
  if (!row) return null
  return { locationId: row.location_id ?? "", opened: Boolean(row.opened_on_add) }
}
