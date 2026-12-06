import { doublePrecision, index, pgTable, timestamp, unique, uuid } from "drizzle-orm/pg-core"
import { household } from "./household"
import { product } from "./product"
import { unit } from "./unit"

// The product's conversion table: "1 ⟨from⟩ = ⟨amount⟩ ⟨to⟩", e.g. "1 bottle =
// 300 ml", "1 cup = 185 g", "1 case = 12 bottles". Either side can be a standard
// unit or one of the product's named units. Only for conversions that depend on
// the product — standard units in the same category already convert via
// unit.toBaseFactor. Clients chain rows (bottle → ml → g). Optional: a product
// with no rows works, it just can't convert between categories.
//
// One row per (product, from, to). Deleting a named unit deletes its rows.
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
      .references(() => unit.id, { onDelete: "cascade" }),
    amount: doublePrecision("amount").notNull(),
    toUnitId: uuid("to_unit_id")
      .notNull()
      .references(() => unit.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    unique("product_conversion_product_from_to_unique").on(
      table.productId,
      table.fromUnitId,
      table.toUnitId,
    ),
    index("product_conversion_household_id_idx").on(table.householdId),
  ],
)
