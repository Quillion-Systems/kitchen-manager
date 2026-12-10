import { sql } from "drizzle-orm"
import {
  type AnyPgColumn,
  check,
  doublePrecision,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core"
import { household } from "./household"
import { product } from "./product"
import { user } from "./schema"
import { unit } from "./unit"

// Recipes belong to a household, like products. Deleting is a soft delete; the
// ingredients, steps and tag links stay (hidden, since every read goes through
// a live recipe), so an offline edit to a deleted recipe's step still uploads.
//
// A recipe can make a product ("Homemade bolognese", "Pizza dough"), which
// other recipes can then use as an ingredient. Servings is what quantities
// scale from; it may be empty only when the recipe makes a product (checked
// here and by the API).
//
// Products are only ever hard-deleted along with their household, so the
// product foreign keys cascade. When a product is soft-deleted, the API turns
// its ingredients into plain names and clears it as a recipe's yield, because
// devices never see deleted products and couldn't show their names.
export const recipe = pgTable(
  "recipe",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    // Who added it. Null once their account is deleted.
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    title: text("title").notNull(),
    description: text("description"),
    servings: integer("servings"),
    prepMinutes: integer("prep_minutes"),
    cookMinutes: integer("cook_minutes"),
    notes: text("notes"),
    imageUrl: text("image_url"),
    // Where it came from, for imported recipes.
    sourceUrl: text("source_url"),
    // What it makes: "1 L of Homemade bolognese". Amount and unit are optional.
    yieldsProductId: uuid("yields_product_id").references(() => product.id, {
      onDelete: "cascade",
    }),
    yieldAmount: doublePrecision("yield_amount"),
    yieldUnitId: uuid("yield_unit_id").references(() => unit.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [
    index("recipe_household_id_idx").on(table.householdId),
    check(
      "recipe_servings_or_yield_check",
      sql`${table.servings} IS NOT NULL OR ${table.yieldsProductId} IS NOT NULL`,
    ),
    check(
      "recipe_yield_needs_product_check",
      sql`${table.yieldsProductId} IS NOT NULL OR (${table.yieldAmount} IS NULL AND ${table.yieldUnitId} IS NULL)`,
    ),
  ],
)

// One line of a recipe's ingredient list. Either a product the household
// tracks (`productId`) or a plain name for a staple nobody tracks ("Water"),
// never both. The unit is a unit row, free text ("pinch"), or neither (a
// plain count, or "to taste" with no amount). A product's own units ("slice")
// only go with that product: a trigger in the migration checks it.
export const recipeIngredient = pgTable(
  "recipe_ingredient",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    recipeId: uuid("recipe_id")
      .notNull()
      .references(() => recipe.id, { onDelete: "cascade" }),
    productId: uuid("product_id").references(() => product.id, { onDelete: "cascade" }),
    name: text("name"),
    amount: doublePrecision("amount"),
    unitId: uuid("unit_id").references(() => unit.id, { onDelete: "set null" }),
    unitText: text("unit_text"),
    // Prep note: "finely chopped".
    note: text("note"),
    // Optional heading it sits under: "For the sauce".
    section: text("section"),
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    index("recipe_ingredient_household_id_idx").on(table.householdId),
    index("recipe_ingredient_recipe_id_idx").on(table.recipeId),
    index("recipe_ingredient_product_id_idx").on(table.productId),
    check(
      "recipe_ingredient_product_or_name_check",
      sql`(${table.productId} IS NULL) <> (${table.name} IS NULL)`,
    ),
    check(
      "recipe_ingredient_one_unit_check",
      sql`${table.unitId} IS NULL OR ${table.unitText} IS NULL`,
    ),
  ],
)

// One step of a recipe's method.
export const recipeStep = pgTable(
  "recipe_step",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    recipeId: uuid("recipe_id")
      .notNull()
      .references(() => recipe.id, { onDelete: "cascade" }),
    text: text("text").notNull(),
    // Optional heading it sits under: "Make the sauce".
    section: text("section"),
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    index("recipe_step_household_id_idx").on(table.householdId),
    index("recipe_step_recipe_id_idx").on(table.recipeId),
  ],
)

// A household's recipe tags ("Dinner", "Vegan"). Separate from product tags
// but the same rules: see product-tag.ts.
export const recipeTag = pgTable(
  "recipe_tag",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    mergedIntoId: uuid("merged_into_id").references((): AnyPgColumn => recipeTag.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [index("recipe_tag_household_id_idx").on(table.householdId)],
)

// One tag on one recipe. Hard delete, like product tag links.
export const recipeTagLink = pgTable(
  "recipe_tag_link",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    recipeId: uuid("recipe_id")
      .notNull()
      .references(() => recipe.id, { onDelete: "cascade" }),
    tagId: uuid("tag_id")
      .notNull()
      .references(() => recipeTag.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("recipe_tag_link_household_id_idx").on(table.householdId),
    index("recipe_tag_link_tag_id_idx").on(table.tagId),
    unique("recipe_tag_link_recipe_tag_unique").on(table.recipeId, table.tagId),
  ],
)

// Every household starts with these; the migration seeds them for households
// that existed before.
export const DEFAULT_RECIPE_TAGS = [
  "Breakfast",
  "Lunch",
  "Dinner",
  "Dessert",
  "Snack",
  "Side",
  "Drink",
  "Baking",
  "Vegetarian",
  "Vegan",
  "Quick",
  "Meal prep",
] as const
