import { MEAL_PLAN_LIMITS } from "@kitchen-manager/validation"
import type { AbstractPowerSyncDatabase } from "@powersync/common"
import { moveItem, parseAmount } from "./recipes"

// Meal plans, shared by the web and mobile screens: meal slots, the entries on
// the household and personal plans, how a day is laid out, week dates, and the
// local writes. Each row uploads on its own (see the connector).

type Db = Pick<AbstractPowerSyncDatabase, "execute" | "get" | "getAll" | "getOptional">

export type Plan = "household" | "personal"

// ---------------------------------------------------------------------------
// Dates. Entries sit on calendar dates ("2026-12-14"), not moments, so all the
// arithmetic is on the date itself (in UTC, where there's no daylight saving)
// and never on a local time.

const DAY_MS = 24 * 60 * 60 * 1000
const toDate = (date: string) => new Date(`${date}T00:00:00Z`)
const fromDate = (d: Date) => d.toISOString().slice(0, 10)

// Today, or the given moment, as the date on the device's own calendar.
export function planDate(at: Date = new Date()): string {
  const local = new Date(at.getTime() - at.getTimezoneOffset() * 60_000)
  return fromDate(local)
}

export function addDays(date: string, days: number): string {
  return fromDate(new Date(toDate(date).getTime() + days * DAY_MS))
}

// The Monday on or before the date. Weeks start on Monday.
export function weekStart(date: string): string {
  const weekday = toDate(date).getUTCDay() // 0 = Sunday
  return addDays(date, -((weekday + 6) % 7))
}

// The seven dates of the week starting on `start`.
export function weekDates(start: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(start, i))
}

// ---------------------------------------------------------------------------
// Reading

// How many people are in the household. The Personal / Household tabs only
// show once there's more than one.
export const HOUSEHOLD_SIZE_QUERY = "SELECT count(*) AS people FROM household_member"

export type MealSlotRow = { id: string; name: string; position: number }
export const MEAL_SLOTS_QUERY =
  "SELECT id, name, position FROM meal_slot ORDER BY position, lower(name)"

// An entry with what it links to, if this device has it. `display_name` is the
// live title or name, or the saved copy when the recipe or product is out of
// reach; `kind` says what it is now (a recipe out of reach reads as a note).
export type PlanEntryRow = {
  id: string
  owner_id: string | null
  date: string
  slot_id: string | null
  slot_name: string | null
  position: number
  recipe_id: string | null
  product_id: string | null
  name: string
  servings: number | null
  amount: number | null
  unit_id: string | null
  unit_name: string | null
  kind: "recipe" | "product" | "note"
  display_name: string
  unit_label: string | null
  recipe_servings: number | null
  // The recipe's picture. Products have none yet.
  image_url: string | null
}

const planQuery = (owner: string) => `
  SELECT e.id, e.owner_id, e.date, e.slot_id, e.slot_name, e.position,
    e.recipe_id, e.product_id, e.name, e.servings, e.amount, e.unit_id, e.unit_name,
    CASE WHEN r.id IS NOT NULL THEN 'recipe' WHEN p.id IS NOT NULL THEN 'product' ELSE 'note' END AS kind,
    coalesce(r.title, p.name, e.name) AS display_name,
    coalesce(u.abbreviation, e.unit_name) AS unit_label,
    r.servings AS recipe_servings, r.image_url
  FROM meal_plan_entry e
  LEFT JOIN recipe r ON r.id = e.recipe_id
  LEFT JOIN product p ON p.id = e.product_id
  LEFT JOIN unit u ON u.id = e.unit_id
  WHERE e.owner_id IS ${owner} AND e.date >= ?1 AND e.date <= ?2
  ORDER BY e.date, e.position, e.created_at`

// One plan's entries between two dates, inclusive (?1, ?2). A device only
// ever has its own person's personal entries.
export const HOUSEHOLD_PLAN_QUERY = planQuery("NULL")
export const PERSONAL_PLAN_QUERY = planQuery("NOT NULL")
export const planQueryFor = (plan: Plan) =>
  plan === "household" ? HOUSEHOLD_PLAN_QUERY : PERSONAL_PLAN_QUERY

// The slot an entry shows under, or null for "Other". The household plan goes
// by the slot itself. A personal entry may come from another household, so it
// falls back to a slot with the same name here.
export function slotFor(
  entry: Pick<PlanEntryRow, "owner_id" | "slot_id" | "slot_name">,
  slots: MealSlotRow[],
): string | null {
  if (entry.slot_id && slots.some((s) => s.id === entry.slot_id)) return entry.slot_id
  if (entry.owner_id === null || !entry.slot_name) return null
  const name = entry.slot_name.toLowerCase()
  return slots.find((s) => s.name.toLowerCase() === name)?.id ?? null
}

// One heading of a day: a slot, or "Other" (slot null). When the household has
// no slots at all, a day is a single group with no heading (label null).
export type DayGroup<E> = { slot: MealSlotRow | null; label: string | null; entries: E[] }

export function dayGroups<E extends Pick<PlanEntryRow, "owner_id" | "slot_id" | "slot_name">>(
  entries: E[],
  slots: MealSlotRow[],
): DayGroup<E>[] {
  if (slots.length === 0) return [{ slot: null, label: null, entries }]
  const groups: DayGroup<E>[] = [
    ...slots.map((slot) => ({ slot, label: slot.name, entries: [] as E[] })),
    { slot: null, label: "Other", entries: [] },
  ]
  for (const entry of entries) {
    const id = slotFor(entry, slots)
    const group = groups.find((g) => (g.slot?.id ?? null) === id) ?? groups[groups.length - 1]
    group?.entries.push(entry)
  }
  return groups
}

// The first slot of the day with nothing in it, to suggest when adding.
export function nextEmptySlot(groups: DayGroup<unknown>[]): MealSlotRow | null {
  return groups.find((g) => g.slot && g.entries.length === 0)?.slot ?? null
}

// The one entry that stands for a day in a short list: its dinner, or else the
// first thing planned.
export function mainEntry<E>(groups: DayGroup<E>[]): E | null {
  const filled = groups.filter((g) => g.entries.length > 0)
  const dinner = filled.find((g) => g.slot?.name.trim().toLowerCase() === "dinner")
  return (dinner ?? filled[0])?.entries[0] ?? null
}

// ---------------------------------------------------------------------------
// Labels

const DATE_LABELS = {
  weekday: { weekday: "short" }, // Wed
  day: { weekday: "long" }, // Wednesday
  number: { day: "numeric" }, // 30
  monthDay: { month: "short", day: "numeric" }, // Dec 30
  short: { weekday: "short", month: "short", day: "numeric" }, // Wed, Dec 30
} satisfies Record<string, Intl.DateTimeFormatOptions>

// A calendar date in the device's own language. Shown in UTC, where
// "2026-12-30" is midnight on the 30th, never the evening before.
export function planDateLabel(date: string, style: keyof typeof DATE_LABELS = "short"): string {
  return toDate(date).toLocaleDateString(undefined, { ...DATE_LABELS[style], timeZone: "UTC" })
}

// True when an entry was a recipe or product this device can no longer find:
// it reads as a note, under its saved name.
export function isGone(entry: Pick<PlanEntryRow, "kind" | "recipe_id" | "product_id">): boolean {
  return entry.kind === "note" && (entry.recipe_id !== null || entry.product_id !== null)
}

// "4 servings", "1 cup", or null when there's nothing to say.
export function planEntryDetail(
  entry: Pick<
    PlanEntryRow,
    "kind" | "recipe_id" | "product_id" | "servings" | "amount" | "unit_label"
  >,
): string | null {
  if (isGone(entry)) return `No longer in your ${entry.recipe_id ? "recipes" : "products"}`
  if (entry.kind === "recipe" && entry.servings) {
    return `${entry.servings} ${entry.servings === 1 ? "serving" : "servings"}`
  }
  if (entry.kind === "product" && entry.amount !== null) {
    return [entry.amount, entry.unit_label].filter(Boolean).join(" ")
  }
  return null
}

// ---------------------------------------------------------------------------
// Meal slots

export function slotNameProblem(
  name: string,
  slots: MealSlotRow[],
  exceptId?: string,
): string | null {
  const trimmed = name.trim()
  if (!trimmed) return "Give the meal a name"
  if (trimmed.length > MEAL_PLAN_LIMITS.slotName) {
    return `Keep it under ${MEAL_PLAN_LIMITS.slotName} characters`
  }
  if (trimmed.toLowerCase() === "other") return `"Other" is always there already`
  const taken = slots.find(
    (s) => s.id !== exceptId && s.name.toLowerCase() === trimmed.toLowerCase(),
  )
  return taken ? `There's already a meal called "${taken.name}"` : null
}

// Adds a slot at the end. Returns a problem to show, or null.
export async function addSlot(db: Db, name: string, slots: MealSlotRow[]) {
  const problem = slotNameProblem(name, slots)
  if (problem) return problem
  const position = Math.max(-1, ...slots.map((s) => s.position)) + 1
  const now = new Date().toISOString()
  await db.execute(
    "INSERT INTO meal_slot (id, name, position, created_at, updated_at) VALUES (uuid(), ?, ?, ?, ?)",
    [name.trim(), position, now, now],
  )
  return null
}

export async function renameSlot(db: Db, id: string, name: string, slots: MealSlotRow[]) {
  const problem = slotNameProblem(name, slots, id)
  if (problem) return problem
  await db.execute("UPDATE meal_slot SET name = ?, updated_at = ? WHERE id = ?", [
    name.trim(),
    new Date().toISOString(),
    id,
  ])
  return null
}

// Moves a slot up (-1) or down (+1), renumbering them all so the order sticks
// even if positions had gaps or ties.
export async function moveSlot(db: Db, slots: MealSlotRow[], index: number, delta: -1 | 1) {
  await renumber(db, "meal_slot", moveItem(slots, index, delta))
}

// Moves a slot in front of another one, or to the end, however far that is.
export async function placeSlot(db: Db, slots: MealSlotRow[], id: string, before: string | null) {
  await renumber(db, "meal_slot", putBefore(slots, id, before))
}

// Its entries fall into "Other" (the server clears their slot).
export async function deleteSlot(db: Db, id: string) {
  await db.execute("DELETE FROM meal_slot WHERE id = ?", [id])
}

// ---------------------------------------------------------------------------
// Entries

export type PlanEntryForm = {
  kind: "recipe" | "product" | "note"
  recipeId: string | null
  productId: string | null
  // The note's text.
  text: string
  servings: string
  amount: string
  unitId: string | null
}

export const emptyPlanEntryForm = (kind: PlanEntryForm["kind"] = "recipe"): PlanEntryForm => ({
  kind,
  recipeId: null,
  productId: null,
  text: "",
  servings: "",
  amount: "",
  unitId: null,
})

export function toPlanEntryForm(row: PlanEntryRow): PlanEntryForm {
  return {
    kind: row.kind,
    recipeId: row.kind === "recipe" ? row.recipe_id : null,
    productId: row.kind === "product" ? row.product_id : null,
    text: row.kind === "note" ? row.display_name : "",
    servings: row.servings === null ? "" : String(row.servings),
    amount: row.amount === null ? "" : String(row.amount),
    unitId: row.unit_id,
  }
}

export function planEntryProblem(form: PlanEntryForm): string | null {
  if (form.kind === "recipe" && !form.recipeId) return "Pick a recipe"
  if (form.kind === "product" && !form.productId) return "Pick a product"
  if (form.kind === "note") {
    const text = form.text.trim()
    if (!text) return "Write something, e.g. Leftovers"
    if (text.length > MEAL_PLAN_LIMITS.name) {
      return `Keep it under ${MEAL_PLAN_LIMITS.name} characters`
    }
  }
  if (form.kind === "recipe" && form.servings.trim()) {
    const n = Number(form.servings)
    if (!Number.isInteger(n) || n < 1 || n > MEAL_PLAN_LIMITS.servings) {
      return `Servings is a whole number from 1 to ${MEAL_PLAN_LIMITS.servings}`
    }
  }
  if (form.kind === "product" && Number.isNaN(parseAmount(form.amount))) {
    return "Amount is a number, like 2, 1.5 or 1/2"
  }
  return null
}

// Where a new entry goes.
export type PlanPlace = {
  plan: Plan
  // The signed-in person, who owns a personal entry.
  userId: string
  date: string
  slot: MealSlotRow | null
}

// The columns a form saves, with the saved copies of names looked up from
// what this device has.
async function entryColumns(db: Db, form: PlanEntryForm) {
  if (form.kind === "recipe" && form.recipeId) {
    const r = await db.getOptional<{ title: string; servings: number | null }>(
      "SELECT title, servings FROM recipe WHERE id = ?",
      [form.recipeId],
    )
    return {
      recipe_id: form.recipeId,
      product_id: null,
      name: r?.title ?? "Recipe",
      // Left blank, it starts from the recipe's own servings.
      servings: form.servings.trim() ? Number(form.servings) : (r?.servings ?? null),
      amount: null,
      unit_id: null,
      unit_name: null,
    }
  }
  if (form.kind === "product" && form.productId) {
    const p = await db.getOptional<{ name: string }>("SELECT name FROM product WHERE id = ?", [
      form.productId,
    ])
    const u = form.unitId
      ? await db.getOptional<{ label: string }>(
          "SELECT coalesce(abbreviation, name) AS label FROM unit WHERE id = ?",
          [form.unitId],
        )
      : null
    return {
      recipe_id: null,
      product_id: form.productId,
      name: p?.name ?? "Product",
      servings: null,
      amount: parseAmount(form.amount),
      unit_id: form.unitId,
      unit_name: u?.label ?? null,
    }
  }
  return {
    recipe_id: null,
    product_id: null,
    name: form.text.trim(),
    servings: null,
    amount: null,
    unit_id: null,
    unit_name: null,
  }
}

// Adds an entry at the end of its slot. Returns a problem to show, or null.
export async function addPlanEntry(db: Db, place: PlanPlace, form: PlanEntryForm) {
  const problem = planEntryProblem(form)
  if (problem) return problem
  const columns = await entryColumns(db, form)
  const { last } = await db.get<{ last: number | null }>(
    `SELECT max(position) AS last FROM meal_plan_entry
     WHERE date = ? AND owner_id IS ${place.plan === "household" ? "NULL" : "NOT NULL"}
       AND slot_id IS ?`,
    [place.date, place.slot?.id ?? null],
  )
  const now = new Date().toISOString()
  await db.execute(
    `INSERT INTO meal_plan_entry (id, owner_id, date, slot_id, slot_name, position,
       recipe_id, product_id, name, servings, amount, unit_id, unit_name, created_at, updated_at)
     VALUES (uuid(), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      place.plan === "personal" ? place.userId : null,
      place.date,
      place.slot?.id ?? null,
      place.slot?.name ?? null,
      (last ?? -1) + 1,
      columns.recipe_id,
      columns.product_id,
      columns.name,
      columns.servings,
      columns.amount,
      columns.unit_id,
      columns.unit_name,
      now,
      now,
    ],
  )
  return null
}

// Saves an edited entry: what it is, servings, amount. Stays where it is.
export async function updatePlanEntry(db: Db, id: string, form: PlanEntryForm) {
  const problem = planEntryProblem(form)
  if (problem) return problem
  const c = await entryColumns(db, form)
  await db.execute(
    `UPDATE meal_plan_entry SET recipe_id = ?, product_id = ?, name = ?, servings = ?,
       amount = ?, unit_id = ?, unit_name = ?, updated_at = ? WHERE id = ?`,
    [
      c.recipe_id,
      c.product_id,
      c.name,
      c.servings,
      c.amount,
      c.unit_id,
      c.unit_name,
      new Date().toISOString(),
      id,
    ],
  )
  return null
}

export async function deletePlanEntry(db: Db, id: string) {
  await db.execute("DELETE FROM meal_plan_entry WHERE id = ?", [id])
}

// Moves an entry up (-1) or down (+1) among the entries of its group.
export async function movePlanEntry(
  db: Db,
  entries: Pick<PlanEntryRow, "id" | "position">[],
  index: number,
  delta: -1 | 1,
) {
  await renumber(db, "meal_plan_entry", moveItem(entries, index, delta))
}

// Where an entry can be dropped: a meal of a day, in front of another entry or at
// the end. `slot` null is "Other".
export type PlanSpot = { date: string; slot: MealSlotRow | null; before: string | null }

// The list with one item moved in front of another, or to the end.
export function putBefore<T extends { id: string }>(items: T[], id: string, before: string | null) {
  const item = items.find((i) => i.id === id)
  if (!item || id === before) return items
  const rest = items.filter((i) => i !== item)
  const at = before === null ? -1 : rest.findIndex((i) => i.id === before)
  rest.splice(at < 0 ? rest.length : at, 0, item)
  return rest
}

// The entries as they'd be with one of them moved, to show before it's saved.
export function withEntryAt<E extends EntryPlace>(entries: E[], id: string, spot: PlanSpot): E[] {
  return putBefore(entries, id, spot.before).map((entry) =>
    entry.id === id
      ? {
          ...entry,
          date: spot.date,
          slot_id: spot.slot?.id ?? null,
          slot_name: spot.slot?.name ?? null,
        }
      : entry,
  )
}
type EntryPlace = Pick<PlanEntryRow, "id" | "date" | "slot_id" | "slot_name">

// Moves an entry to any meal of any day. Reads what's already there, so the day
// doesn't have to be one the screen has loaded.
export async function placePlanEntry(
  db: Db,
  entry: Pick<PlanEntryRow, "id" | "owner_id">,
  spot: PlanSpot,
  slots: MealSlotRow[],
) {
  type Row = Pick<PlanEntryRow, "id" | "owner_id" | "slot_id" | "slot_name" | "position">
  const day = await db.getAll<Row>(
    `SELECT id, owner_id, slot_id, slot_name, position FROM meal_plan_entry
     WHERE date = ? AND owner_id IS ${entry.owner_id === null ? "NULL" : "NOT NULL"} AND id <> ?
     ORDER BY position, created_at`,
    [spot.date, entry.id],
  )
  const meal = day.filter((e) => slotFor(e, slots) === (spot.slot?.id ?? null))
  await db.execute(
    "UPDATE meal_plan_entry SET date = ?, slot_id = ?, slot_name = ?, updated_at = ? WHERE id = ?",
    [spot.date, spot.slot?.id ?? null, spot.slot?.name ?? null, new Date().toISOString(), entry.id],
  )
  // -1 is never a real position, so the moved entry always gets a new one.
  const moved = { id: entry.id, position: -1 }
  await renumber(db, "meal_plan_entry", putBefore([...meal, moved], entry.id, spot.before))
}

// Writes positions 0, 1, 2… in list order, touching only rows that changed.
async function renumber(
  db: Db,
  table: "meal_slot" | "meal_plan_entry",
  items: { id: string; position: number }[],
) {
  const now = new Date().toISOString()
  for (const [position, item] of items.entries()) {
    if (item.position === position) continue
    await db.execute(`UPDATE ${table} SET position = ?, updated_at = ? WHERE id = ?`, [
      position,
      now,
      item.id,
    ])
  }
}

// ---------------------------------------------------------------------------
// Undo

// Where an entry is now, as a spot to move it back to: its meal, in front of
// whatever follows it there. `entries` is the plan as shown, in order.
export function spotOf(
  entry: PlanEntryRow,
  entries: PlanEntryRow[],
  slots: MealSlotRow[],
): PlanSpot {
  const slotId = slotFor(entry, slots)
  const meal = entries.filter((e) => e.date === entry.date && slotFor(e, slots) === slotId)
  const next = meal[meal.findIndex((e) => e.id === entry.id) + 1]
  return {
    date: entry.date,
    slot: slots.find((s) => s.id === slotId) ?? null,
    before: next?.id ?? null,
  }
}

// The local row's columns, to write it back unchanged.
async function rowOf(db: Db, table: "meal_slot" | "meal_plan_entry", id: string) {
  return db.getOptional<Record<string, unknown>>(`SELECT * FROM ${table} WHERE id = ?`, [id])
}
async function putBack(
  db: Db,
  table: "meal_slot" | "meal_plan_entry",
  row: Record<string, unknown>,
) {
  const columns = Object.keys(row)
  await db.execute(
    `INSERT INTO ${table} (${columns.join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`,
    Object.values(row),
  )
}

// Deletes an entry. Resolves with a function that puts it back as it was, same
// id and all, for Undo.
export async function removePlanEntry(db: Db, id: string): Promise<() => Promise<void>> {
  const row = await rowOf(db, "meal_plan_entry", id)
  await deletePlanEntry(db, id)
  return async () => {
    if (row) await putBack(db, "meal_plan_entry", row)
  }
}

// Deletes a slot. Resolves with a function that brings it back and returns its
// entries to it (the server will have moved them to "Other"), for Undo.
export async function removeSlot(db: Db, id: string): Promise<() => Promise<void>> {
  const row = await rowOf(db, "meal_slot", id)
  const entries = await db.getAll<{ id: string }>(
    "SELECT id FROM meal_plan_entry WHERE slot_id = ?",
    [id],
  )
  await deleteSlot(db, id)
  return async () => {
    if (!row) return
    await putBack(db, "meal_slot", row)
    const now = new Date().toISOString()
    for (const entry of entries) {
      await db.execute(
        "UPDATE meal_plan_entry SET slot_id = ?, slot_name = ?, updated_at = ? WHERE id = ?",
        [id, row.name, now, entry.id],
      )
    }
  }
}
