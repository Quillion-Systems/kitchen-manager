// RN mirror of apps/web/src/components/pantry-items.ts.
import type { ProductListItem } from "./ProductTable"

// The things in a pantry, as its components take them: each item once, with
// every purchase of it (a "lot") that's still around. An item without lots is
// one the household has run out of. Presentational: the caller maps synced rows
// onto these.

export type PantryLot = {
  id: string
  quantity: number
  // One of it: "jar", "g".
  unit: string
  place: string
  // "2027-01-17", or null when it has no date.
  expiresOn: string | null
}

export type PantryItem = {
  id: string
  name: string
  brand?: string | null
  tags: ReadonlyArray<string>
  isNonFood?: boolean
  imageUrl?: string | null
  lots: ReadonlyArray<PantryLot>
  // What the add form fills in, from the last purchase.
  usual?: { unit: string; place: string }
  shelfLifeDays?: number | null
  // ISO timestamp, for the "Newest" order.
  addedAt?: string | null
}

const DAY_MS = 86_400_000
const FRACTIONS: [number, string][] = [
  [0.25, "¼"],
  [0.5, "½"],
  [0.75, "¾"],
]
// Written the same for one and for many.
const SYMBOLS = ["g", "kg", "mg", "ml", "mL", "l", "L", "oz", "fl oz", "lb", "tbsp", "tsp", "each"]

// "½", "1½", "2.4"
export function quantityText(quantity: number): string {
  const whole = Math.floor(quantity)
  const part = FRACTIONS.find(([value]) => Math.abs(quantity - whole - value) < 0.01)
  return part ? `${whole || ""}${part[1]}` : String(Math.round(quantity * 100) / 100)
}

// "jar" or "jars", whichever goes with the quantity.
export function unitWord(quantity: number, unit: string): string {
  if ((quantity > 0 && quantity <= 1) || SYMBOLS.includes(unit)) return unit
  if (/(?:x|s|ch|sh)$/.test(unit)) return `${unit}es`
  if (/[^aeiou]y$/.test(unit)) return `${unit.slice(0, -1)}ies`
  return unit === "loaf" ? "loaves" : `${unit}s`
}

// "½ jar", "3 boxes", "1.2 kg"
export function amountText(quantity: number, unit: string): string {
  if (unit === "g" && quantity >= 1000) return amountText(quantity / 1000, "kg")
  return `${quantityText(quantity)} ${unitWord(quantity, unit)}`
}

// How far the plus and minus buttons go: whole ones, or halves at one and
// under. Weights and volumes go in fifties.
export function quantitySteps(unit: string): { step: number; fine: number } {
  if (unit === "g" || unit === "ml" || unit === "mL") return { step: 50, fine: 50 }
  if (unit === "kg" || unit === "L" || unit === "l") return { step: 0.1, fine: 0.1 }
  return { step: 1, fine: 0.5 }
}

export const byExpiry = (a: PantryLot, b: PantryLot) =>
  (a.expiresOn ?? "9999").localeCompare(b.expiresOn ?? "9999")

// Everything at home, or null when it's out. Lots in other units aren't
// converted here: those show as the first lot's amount and how many more.
export function totalText({ lots }: Pick<PantryItem, "lots">): string | null {
  const first = lots[0]
  if (!first) return null
  const same = lots.filter((lot) => lot.unit === first.unit)
  const text = amountText(
    same.reduce((sum, lot) => sum + lot.quantity, 0),
    first.unit,
  )
  return same.length === lots.length ? text : `${text} + ${lots.length - same.length} more`
}

// "Fridge, Freezer", the one to use first leading.
export const placesText = ({ lots }: Pick<PantryItem, "lots">) =>
  [...new Set([...lots].sort(byExpiry).map((lot) => lot.place))].join(", ") || null

export function expiryOf(expiresOn: string | null | undefined, today: string) {
  if (!expiresOn) return null
  const at = Date.parse(`${expiresOn}T00:00:00Z`)
  const daysLeft = Math.round((at - Date.parse(`${today}T00:00:00Z`)) / DAY_MS)
  const far = expiresOn.slice(0, 4) !== today.slice(0, 4) && daysLeft > 180
  const date = new Date(at).toLocaleDateString("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    year: far ? "numeric" : undefined,
  })
  return { date, daysLeft }
}

export const addDaysTo = (date: string, days: number) =>
  new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10)

// Two spellings of one name compare equal: capitals, accents, punctuation,
// plurals and word order don't count.
export const nameKey = (text?: string | null) =>
  (text ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f'’]/g, "")
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .map((word) =>
      word
        .replace(/ies$/, "y")
        .replace(/oes$/, "o")
        .replace(/([^s])s$/, "$1"),
    )
    .sort()
    .join(" ")

export const sameName = <T extends { name: string }>(items: ReadonlyArray<T>, name: string) => {
  const key = nameKey(name)
  return key ? items.filter((item) => nameKey(item.name) === key) : []
}

// An item as a row of the list.
export const toListItem = (item: PantryItem, today: string): ProductListItem => ({
  id: item.id,
  name: item.name,
  brand: item.brand,
  tags: item.tags,
  isNonFood: item.isNonFood,
  imageUrl: item.imageUrl,
  onHand: totalText(item),
  place: placesText(item),
  expires: expiryOf([...item.lots].sort(byExpiry)[0]?.expiresOn, today),
  addedAt: item.addedAt,
})
