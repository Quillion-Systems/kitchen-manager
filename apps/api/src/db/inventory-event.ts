import { sql } from "drizzle-orm"
import { check, index, numeric, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core"
import { household } from "./household"
import { inventory } from "./inventory"
import { location } from "./location"
import { user } from "./schema"
import { unit } from "./unit"

// What happened to an inventory item after it was added: some was used or
// wasted, the amount was corrected, it was moved, or it was opened. The amount
// left is never stored; clients work it out from the item's starting qty minus
// these events, converting each event's unit to the item's. That way two
// offline devices each logging "used 1 egg" sync to 2 eggs used, with nothing
// to conflict.
//
//   - used / wasted: qty > 0 in unit_id. wasted may give a reason.
//   - adjusted:      a signed correction (qty != 0) in unit_id; +1 means one
//                    more than the log said.
//   - moved:         location_id is where it went (null = no location).
//   - opened:        no amount.
//
// Soft-delete via deleted_at, so removing a mistaken entry syncs to every
// device and the amount left recalculates.
export const inventoryEvent = pgTable(
  "inventory_event",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    inventoryId: uuid("inventory_id")
      .notNull()
      .references(() => inventory.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    qty: numeric("qty", { precision: 20, scale: 10 }),
    unitId: uuid("unit_id").references(() => unit.id),
    reason: text("reason"),
    locationId: uuid("location_id").references(() => location.id, { onDelete: "set null" }),
    // When it happened, as the user remembers it. Can be backdated.
    occurredAt: timestamp("occurred_at", { withTimezone: true }).defaultNow().notNull(),
    // Who logged it. Kept when the item is shared and the user later leaves.
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [
    index("inventory_event_household_id_idx").on(table.householdId),
    index("inventory_event_inventory_id_idx").on(table.inventoryId),
    check(
      "inventory_event_kind_check",
      sql`${table.kind} IN ('used', 'wasted', 'adjusted', 'moved', 'opened')`,
    ),
  ],
)
