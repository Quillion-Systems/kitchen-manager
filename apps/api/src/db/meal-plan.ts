import { sql } from "drizzle-orm"
import {
  check,
  date,
  doublePrecision,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core"
import { household } from "./household"
import { product } from "./product"
import { recipe } from "./recipe"
import { user } from "./schema"
import { unit } from "./unit"

// A household's meal slots ("Breakfast", "Dinner"), in order. Names are unique
// per household, case-insensitively (an expression index in the migration),
// because personal plan entries find their slot by name after their owner
// moves to another household. Deleting is a hard delete: entries in the slot
// fall into the day's "Other" group (slot_id is set null).
export const mealSlot = pgTable(
  "meal_slot",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [index("meal_slot_household_id_idx").on(table.householdId)],
)

// One thing planned for one day: a recipe, a product or a plain note.
//
// An entry is on the household plan (household_id) or on one person's
// personal plan (owner_id), never both. Personal entries belong to the person,
// not a household, so nothing about leaving or switching households touches
// them: that's why the links below are SET NULL rather than CASCADE.
//
// `name` is a saved copy of the recipe's title or the product's name (or the
// note's text), and `unit_name` of the unit's label, so the entry still reads
// right when its recipe or product is out of reach: deleted, or in a household
// its owner has left. Devices show the live name when they have the row.
//
// `slot_name` is a saved copy of the slot's name. The household plan only goes
// by slot_id; a personal entry falls back to matching the name in whichever
// household its owner is in now, and lands in "Other" with no match.
export const mealPlanEntry = pgTable(
  "meal_plan_entry",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    householdId: uuid("household_id").references(() => household.id, { onDelete: "cascade" }),
    ownerId: text("owner_id").references(() => user.id, { onDelete: "cascade" }),
    // Who put it on the household plan. Null once their account is deleted.
    addedBy: text("added_by").references(() => user.id, { onDelete: "set null" }),
    // A calendar date, not a moment: Wednesday's dinner stays on Wednesday
    // in every timezone.
    date: date("date", { mode: "string" }).notNull(),
    slotId: uuid("slot_id").references(() => mealSlot.id, { onDelete: "set null" }),
    slotName: text("slot_name"),
    position: integer("position").notNull().default(0),
    recipeId: uuid("recipe_id").references(() => recipe.id, { onDelete: "set null" }),
    productId: uuid("product_id").references(() => product.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    // How many the recipe is planned for; starts from the recipe's servings.
    servings: integer("servings"),
    // How much of the product: "1 cup". Both optional.
    amount: doublePrecision("amount"),
    unitId: uuid("unit_id").references(() => unit.id, { onDelete: "set null" }),
    unitName: text("unit_name"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    index("meal_plan_entry_household_date_idx").on(table.householdId, table.date),
    index("meal_plan_entry_owner_date_idx").on(table.ownerId, table.date),
    index("meal_plan_entry_slot_id_idx").on(table.slotId),
    index("meal_plan_entry_recipe_id_idx").on(table.recipeId),
    index("meal_plan_entry_product_id_idx").on(table.productId),
    check(
      "meal_plan_entry_one_plan_check",
      sql`(${table.householdId} IS NULL) <> (${table.ownerId} IS NULL)`,
    ),
    check(
      "meal_plan_entry_recipe_or_product_check",
      sql`${table.recipeId} IS NULL OR ${table.productId} IS NULL`,
    ),
  ],
)

// Every household starts with these; the migration seeds them for households
// that existed before.
export const DEFAULT_MEAL_SLOTS = ["Breakfast", "Lunch", "Dinner", "Snack"] as const
