import {
  type AnyPgColumn,
  index,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core"
import { household } from "./household"
import { product } from "./product"

// A household's tags for products ("Soda", "Cheese"), for filtering lists.
// Flat, free-form, any number per product. Recipes will get their own tags.
//
// Name is unique per household, case-insensitive, among live tags (an
// expression index in the migration). Deleting or merging is a soft delete:
// the row stays so an offline device's late upload can still find it. A merged
// tag has `mergedIntoId`, and taggings uploaded for it later move to that tag.
export const productTag = pgTable(
  "product_tag",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    mergedIntoId: uuid("merged_into_id").references((): AnyPgColumn => productTag.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [index("product_tag_household_id_idx").on(table.householdId)],
)

// One tag on one product. Hard delete: untagging leaves nothing worth keeping.
// The id is client-minted (PowerSync needs one per row); the pair is unique.
export const productTagLink = pgTable(
  "product_tag_link",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => product.id, { onDelete: "cascade" }),
    tagId: uuid("tag_id")
      .notNull()
      .references(() => productTag.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("product_tag_link_household_id_idx").on(table.householdId),
    index("product_tag_link_tag_id_idx").on(table.tagId),
    unique("product_tag_link_product_tag_unique").on(table.productId, table.tagId),
  ],
)

// Every household starts with these; they behave like any other tag. The
// migration seeds them for households that existed before.
export const DEFAULT_TAGS = [
  "Dairy",
  "Cheese",
  "Produce",
  "Meat",
  "Seafood",
  "Bakery",
  "Baking",
  "Spices",
  "Condiments",
  "Snacks",
  "Soda",
  "Drinks",
  "Frozen",
  "Canned",
  "Cleaning",
  "Personal care",
] as const
