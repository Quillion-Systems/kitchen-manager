import type { AbstractPowerSyncDatabase } from "@powersync/common"
import { addEvent, type EventKind } from "./events"
import { formatQty, type InventoryListRow, todayInput } from "./inventory"
import { type GraphConversion, type GraphUnit, makeConverter, roundAmount } from "./product-units"

// An inventory item's history (used, wasted, adjusted, moved, opened) and the
// amount left worked out from it. The item's qty is what was bought; nothing
// stores what's left, so offline devices logging uses at the same time never
// conflict.

export type WasteReason = "expired" | "spoiled" | "other"
export const WASTE_REASONS: WasteReason[] = ["expired", "spoiled", "other"]

// The kinds that change the amount left.
const AMOUNT_KINDS = "('used', 'wasted', 'adjusted')"

// Every amount entry on the device, to work out each listed item's amount left.
export type AmountEvent = { inventory_id: string; kind: EventKind; qty: string; unit_id: string }
export const AMOUNT_EVENTS_QUERY = `
  SELECT inventory_id, kind, qty, unit_id FROM inventory_event WHERE kind IN ${AMOUNT_KINDS}`

// One item's history, newest first.
export type HistoryRow = {
  id: string
  kind: EventKind
  qty: string | null
  unit_id: string | null
  unit_abbrev: string | null
  reason: WasteReason | null
  location_name: string | null
  occurred_at: string
}
export const HISTORY_QUERY = `
  SELECT e.id, e.kind, e.qty, e.unit_id, u.abbreviation AS unit_abbrev, e.reason,
    l.name AS location_name, e.occurred_at
  FROM inventory_event e
  LEFT JOIN unit u ON u.id = e.unit_id
  LEFT JOIN location l ON l.id = e.location_id
  WHERE e.inventory_id = ?
  ORDER BY e.occurred_at DESC, e.created_at DESC`

// Under this much left (in the item's unit) counts as none: floating-point
// leftovers from conversions shouldn't keep an item on the list.
const EPSILON = 1e-6

export type AmountLeft = {
  // In the unit the item was bought in.
  left: number
  // Entries in a unit the app can't convert to the item's unit. They're kept
  // and counted once a conversion is added.
  uncounted: number
  finished: boolean
}

// Bought, minus what was used or wasted, plus corrections. `convert` turns an
// amount in one unit into the item's unit, or null when nothing connects them
// (makeConverter(...).convert).
export function amountLeft(
  item: { qty: string; unit_id: string },
  events: { kind: string; qty: string | number; unit_id: string }[],
  convert: (qty: number, fromId: string, toId: string) => number | null,
): AmountLeft {
  let left = formatQty(item.qty)
  let uncounted = 0
  for (const event of events) {
    const qty = Number(event.qty)
    const inItemUnit =
      event.unit_id === item.unit_id ? qty : convert(qty, event.unit_id, item.unit_id)
    if (inItemUnit === null) {
      uncounted++
      continue
    }
    left += event.kind === "adjusted" ? inItemUnit : -inItemUnit
  }
  return { left: Math.max(0, left), uncounted, finished: left < EPSILON }
}

// Groups AMOUNT_EVENTS_QUERY rows by item.
export function eventsByItem(events: AmountEvent[]): Map<string, AmountEvent[]> {
  const byItem = new Map<string, AmountEvent[]>()
  for (const event of events) {
    byItem.set(event.inventory_id, [...(byItem.get(event.inventory_id) ?? []), event])
  }
  return byItem
}

// Pairs each listed item with its amount left. One converter per product.
export function withAmountLeft(
  rows: InventoryListRow[],
  events: AmountEvent[],
  units: GraphUnit[],
  conversions: GraphConversion[],
): { row: InventoryListRow; amount: AmountLeft }[] {
  const byItem = eventsByItem(events)
  const converters = new Map<string, ReturnType<typeof makeConverter>>()
  return rows.map((row) => {
    let converter = converters.get(row.product_id)
    if (!converter) {
      converter = makeConverter(units, conversions, row.product_id)
      converters.set(row.product_id, converter)
    }
    return { row, amount: amountLeft(row, byItem.get(row.id) ?? [], converter.convert) }
  })
}

// "1 entry not counted. Add a conversion for its unit."
export function uncountedLabel(uncounted: number): string | null {
  if (uncounted === 0) return null
  return uncounted === 1
    ? "1 entry not counted. Add a conversion for its unit."
    : `${uncounted} entries not counted. Add conversions for their units.`
}

// "Used 200 g", "Wasted 1 Big bag (spoiled)", "Corrected +2 each", "Moved to
// Fridge", "Opened".
export function historyLabel(row: HistoryRow): string {
  const amount =
    `${roundAmount(Math.abs(formatQty(row.qty ?? "0")))} ${row.unit_abbrev ?? ""}`.trim()
  switch (row.kind) {
    case "used":
      return `Used ${amount}`
    case "wasted":
      return `Wasted ${amount}${row.reason ? ` (${row.reason})` : ""}`
    case "adjusted":
      return `Corrected ${formatQty(row.qty ?? "0") > 0 ? "+" : "−"}${amount}`
    case "moved":
      return row.location_name ? `Moved to ${row.location_name}` : "Moved to no location"
    case "opened":
      return "Opened"
  }
}

// ---------------------------------------------------------------------------
// Logging and fixing entries.

class FormError extends Error {}

const QTY_PATTERN = /^(\d+([.,]\d*)?|[.,]\d+)$/

function parseAmount(text: string): number {
  const trimmed = text.trim()
  const qty = Number(trimmed.replace(",", "."))
  if (!QTY_PATTERN.test(trimmed) || !(qty > 0)) {
    throw new FormError("Amount must be more than zero.")
  }
  return qty
}

const DATE_INPUT = /^\d{4}-\d{2}-\d{2}$/

// A picked date is stored as midnight UTC of that date, like purchased_at.
function parseDate(text: string): string {
  const iso = `${text.trim()}T00:00:00.000Z`
  if (!DATE_INPUT.test(text.trim()) || new Date(iso).toISOString() !== iso) {
    throw new FormError(`Date must be a date like ${todayInput()}.`)
  }
  return iso
}

export type UseForm = {
  kind: "used" | "wasted"
  qty: string
  unitId: string
  reason: WasteReason | ""
  date: string // YYYY-MM-DD
}

export function toUseForm(item: InventoryListRow, row?: HistoryRow): UseForm {
  return {
    kind: row?.kind === "wasted" ? "wasted" : "used",
    qty: row?.qty ? String(roundAmount(formatQty(row.qty))) : "",
    unitId: row?.unit_id ?? item.unit_id,
    reason: row?.reason ?? "",
    date: row ? row.occurred_at.slice(0, 10) : todayInput(),
  }
}

// Logs "used" or "wasted", or with `eventId` saves changes to an existing
// entry. Returns a message to show, or null once saved.
export async function saveUse(
  db: AbstractPowerSyncDatabase,
  inventoryId: string,
  form: UseForm,
  eventId?: string,
): Promise<string | null> {
  if (!form.unitId) return "Choose a unit."
  let qty: number
  let occurredAt: string
  try {
    qty = parseAmount(form.qty)
    occurredAt = parseDate(form.date)
  } catch (err) {
    if (err instanceof FormError) return err.message
    throw err
  }
  const reason = form.kind === "wasted" ? form.reason || null : null
  const now = new Date().toISOString()
  if (eventId) {
    await db.execute(
      `UPDATE inventory_event SET qty = ?, unit_id = ?, reason = ?, occurred_at = ?, updated_at = ?
       WHERE id = ?`,
      [String(qty), form.unitId, reason, occurredAt, now, eventId],
    )
  } else {
    await addEvent(db, inventoryId, {
      kind: form.kind,
      qty: String(qty),
      unit_id: form.unitId,
      reason,
      occurred_at: occurredAt,
    })
  }
  return null
}

// "There's actually 3 left": logs the difference from the calculated amount as
// a correction, in the item's unit.
export async function correctAmountLeft(
  db: AbstractPowerSyncDatabase,
  item: { id: string; unit_id: string },
  currentLeft: number,
  actualText: string,
): Promise<string | null> {
  const trimmed = actualText.trim()
  const actual = Number(trimmed.replace(",", "."))
  if (!(trimmed === "0" || QTY_PATTERN.test(trimmed)) || !(actual >= 0)) {
    return "Amount left must be zero or more."
  }
  const delta = actual - currentLeft
  if (Math.abs(delta) < EPSILON) return null
  await addEvent(db, item.id, { kind: "adjusted", qty: String(delta), unit_id: item.unit_id })
  return null
}

export const removeEvent = (db: AbstractPowerSyncDatabase, id: string) =>
  db.execute("DELETE FROM inventory_event WHERE id = ?", [id])
