import { sql } from "drizzle-orm"
import { check, index, numeric, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core"
import { household } from "./household"
import { product } from "./product"

// Units of measurement, used by the inventory model. Two kinds:
//
//   - Standard units (g, kg, ml, cup, each, …): global, seeded by migrations,
//     shared by every household. product_id and household_id are null.
//   - Named units ("bottle", "big bag"): defined by a household for one product,
//     category 'product'. They have no to_base_factor meaning (stored as 1);
//     what they hold comes from product_conversion rows ("1 bottle = 300 ml").
//     Name is unique per product, case-insensitive (expression index in the
//     migration). Deleting the product's row cascades them away.
//
// Conversion within a category is derivable from `toBaseFactor`: each unit
// stores its multiplier against the category's base unit (g for mass, mL for
// volume, each for count), so converting "2 cups" to mL is a single multiply.
// Cross-category conversions (e.g. "1 cup of flour = 120 g") are substance-
// dependent and live in product_conversion.
export const unit = pgTable(
  "unit",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    abbreviation: text("abbreviation").notNull(),
    category: text("category").notNull(),
    toBaseFactor: numeric("to_base_factor", { precision: 20, scale: 10 }).notNull(),
    householdId: uuid("household_id").references(() => household.id, { onDelete: "cascade" }),
    productId: uuid("product_id").references(() => product.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    check("unit_category_check", sql`${table.category} IN ('mass', 'volume', 'count', 'product')`),
    index("unit_product_id_idx").on(table.productId),
  ],
)
