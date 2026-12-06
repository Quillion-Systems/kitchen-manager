import { index, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core"
import { household } from "./household"

// Where a household keeps things: Fridge, Freezer, Pantry, or anything the
// household adds. Inventory rows point here optionally; deleting a location
// sets its items' location_id to null (no location) rather than blocking.
//
// Hard delete, like brand: a deleted location has nothing worth keeping, and
// the FK action clears the references.
//
// Name is unique per household, case-insensitive — an expression index the
// hand-written migration adds (drizzle-kit can't emit those).
export const location = pgTable(
  "location",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [index("location_household_id_idx").on(table.householdId)],
)

// Every household starts with these; they can be renamed or deleted like any
// other. The migration seeds them for households that existed before.
export const DEFAULT_LOCATIONS = ["Fridge", "Freezer", "Pantry"] as const
