import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core"
import { household } from "./household"

// A product's brand ("Barilla"). Optional — an apple doesn't have one. Unique per
// household, case-insensitive, via an expression index in migration 0008.
export const brand = pgTable("brand", {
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
})
