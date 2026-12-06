import { doublePrecision, index, pgTable, timestamp, unique, uuid } from "drizzle-orm/pg-core"
import { household } from "./household"
import { product } from "./product"
import { unit } from "./unit"

// How much of a product one unit holds: "1 package = 500 g", "1 each = 182 g",
// "1 cup = 120 g". Only for conversions that depend on the product — units in the
// same category already convert via unit.toBaseFactor. Optional: a product with no
// rows works, it just can't convert between categories.
//
// Rows are never edited, only replaced, and deletes are real deletes: nothing
// refers back to them, and PowerSync replicates the removal.
export const productConversion = pgTable(
  "product_conversion",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => product.id, { onDelete: "cascade" }),
    fromUnitId: uuid("from_unit_id")
      .notNull()
      .references(() => unit.id),
    amount: doublePrecision("amount").notNull(),
    toUnitId: uuid("to_unit_id")
      .notNull()
      .references(() => unit.id),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    unique("product_conversion_product_from_unique").on(table.productId, table.fromUnitId),
    index("product_conversion_household_id_idx").on(table.householdId),
  ],
)
