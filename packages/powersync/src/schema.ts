import { column, Schema, Table } from "@powersync/common"

// The on-device SQLite mirror of the synced rows, defined once here (via the
// SDK-agnostic @powersync/common) so every surface — web, desktop, and mobile
// — shares one schema and can't drift.
//
// A few PowerSync/SQLite realities shape this:
//   - every table gets an implicit text `id` (the uuid), so we don't declare it
//   - we omit ownership columns (household_id): the sync rules already scope
//     rows to the signed-in user's household, so every row on this device is
//     already in-scope
//   - we omit `deleted_at`: soft-deleted rows fall out of the sync stream, so
//     the device simply never has them
//   - SQLite has no timestamp type — timestamps are stored as ISO strings
const notes = new Table({
  title: column.text,
  body: column.text,
  created_at: column.text,
  updated_at: column.text,
})

const brand = new Table({
  name: column.text,
  created_at: column.text,
  updated_at: column.text,
})

const product = new Table({
  name: column.text,
  brand_id: column.text,
  // Nullable in Postgres; PowerSync treats missing values as null, so no
  // explicit nullability declaration is needed here.
  barcode: column.text,
  source: column.text,
  // 0/1. Null (not yet synced, or created locally without it) means false.
  is_non_food: column.integer,
  // Nutrition facts per 100 g or 100 ml, or per 1 nutrition_unit_id;
  // nutrition_basis is "g", "ml" or "unit".
  nutrition_basis: column.text,
  nutrition_unit_id: column.text,
  serving_size: column.real,
  calories_kcal: column.real,
  protein_g: column.real,
  carbs_g: column.real,
  sugar_g: column.real,
  fiber_g: column.real,
  fat_g: column.real,
  saturated_fat_g: column.real,
  sodium_mg: column.real,
  // Default shelf life in days, from purchase and once opened.
  shelf_life_days: column.integer,
  opened_shelf_life_days: column.integer,
  created_at: column.text,
  updated_at: column.text,
})

// Standard units (global, seeded) and this household's named units ("bottle"),
// which have category "product" and a product_id. Named units are the only
// ones a device writes. `to_base_factor` is text here because SQLite has no
// numeric type and PowerSync preserves Postgres' numeric precision as a string
// on the wire; client code `Number()`-coerces when it needs to do math.
const unit = new Table({
  name: column.text,
  abbreviation: column.text,
  category: column.text,
  to_base_factor: column.text,
  // Set only for named units.
  product_id: column.text,
  created_at: column.text,
  updated_at: column.text,
})

// Per-batch inventory. `qty` is text for the same precision-preservation
// reason as `unit.to_base_factor`. `added_by_user_id` is nullable (DB sets
// it to null on user account deletion so shared-household inventory
// survives); comes across the wire as text-or-null.
const inventory = new Table({
  product_id: column.text,
  qty: column.text,
  unit_id: column.text,
  location_id: column.text,
  expires_at: column.text,
  purchased_at: column.text,
  opened_at: column.text,
  // Text, like qty: Postgres numeric precision is preserved as a string.
  price: column.text,
  notes: column.text,
  added_by_user_id: column.text,
  created_at: column.text,
  updated_at: column.text,
})

// An inventory item's history: used, wasted, adjusted (a signed correction),
// moved (location_id = where to), opened. The amount left is calculated from
// these; see history.ts. `qty` is text like inventory.qty. user_id is set by
// the server from whoever logged it.
const inventory_event = new Table({
  inventory_id: column.text,
  kind: column.text,
  qty: column.text,
  unit_id: column.text,
  reason: column.text,
  location_id: column.text,
  occurred_at: column.text,
  user_id: column.text,
  created_at: column.text,
  updated_at: column.text,
})

// "1 from_unit of this product = amount to_unit", e.g. 1 bottle = 300 ml.
const product_conversion = new Table({
  product_id: column.text,
  from_unit_id: column.text,
  amount: column.real,
  to_unit_id: column.text,
  created_at: column.text,
  updated_at: column.text,
})

// Where a household keeps things (Fridge, Freezer, Pantry, …).
const location = new Table({
  name: column.text,
  created_at: column.text,
  updated_at: column.text,
})

// A household's product tags ("Soda", "Cheese"). `merged_into_id` is only
// ever written on a device, to upload a merge (see tags.ts); it never syncs
// down because merged tags are gone from the server's stream.
const product_tag = new Table({
  name: column.text,
  merged_into_id: column.text,
  created_at: column.text,
  updated_at: column.text,
})

// One tag on one product.
const product_tag_link = new Table({
  product_id: column.text,
  tag_id: column.text,
  created_at: column.text,
})

// A household's recipes. Servings may be empty only when the recipe makes a
// product (yields_product_id). created_by is set by the server.
const recipe = new Table({
  title: column.text,
  description: column.text,
  servings: column.integer,
  prep_minutes: column.integer,
  cook_minutes: column.integer,
  notes: column.text,
  image_url: column.text,
  source_url: column.text,
  yields_product_id: column.text,
  yield_amount: column.real,
  yield_unit_id: column.text,
  created_by: column.text,
  created_at: column.text,
  updated_at: column.text,
})

// One line of a recipe: a tracked product (product_id) or a plain name, never
// both. The unit is a unit row, free text (unit_text, "pinch"), or neither.
const recipe_ingredient = new Table({
  recipe_id: column.text,
  product_id: column.text,
  name: column.text,
  amount: column.real,
  unit_id: column.text,
  unit_text: column.text,
  note: column.text,
  section: column.text,
  position: column.integer,
  created_at: column.text,
  updated_at: column.text,
})

const recipe_step = new Table({
  recipe_id: column.text,
  text: column.text,
  section: column.text,
  position: column.integer,
  created_at: column.text,
  updated_at: column.text,
})

// Recipe tags, like product_tag (merged_into_id only uploads a merge).
const recipe_tag = new Table({
  name: column.text,
  merged_into_id: column.text,
  created_at: column.text,
  updated_at: column.text,
})

const recipe_tag_link = new Table({
  recipe_id: column.text,
  tag_id: column.text,
  created_at: column.text,
})

// Who's in the signed-in user's household (ids only).
const household_member = new Table({
  user_id: column.text,
})

// The household's meal slots, in order ("Breakfast", "Dinner").
const meal_slot = new Table({
  name: column.text,
  position: column.integer,
  created_at: column.text,
  updated_at: column.text,
})

// One thing planned for a day: a recipe, a product or a note. On the household
// plan (owner_id null) or the signed-in person's own (owner_id set; only their
// own ever syncs here). `name`, `unit_name` and `slot_name` are saved copies
// for when the recipe, product, unit or slot is out of reach. `date` is a
// calendar date, "2026-12-14".
const meal_plan_entry = new Table(
  {
    owner_id: column.text,
    added_by: column.text,
    date: column.text,
    slot_id: column.text,
    slot_name: column.text,
    position: column.integer,
    recipe_id: column.text,
    product_id: column.text,
    name: column.text,
    servings: column.integer,
    amount: column.real,
    unit_id: column.text,
    unit_name: column.text,
    created_at: column.text,
    updated_at: column.text,
  },
  { indexes: { by_date: ["date"] } },
)

// The signed-in user's household — a single row. Holds the currency prices use.
const household = new Table({
  name: column.text,
  currency: column.text,
})

export const AppSchema = new Schema({
  household,
  household_member,
  location,
  notes,
  brand,
  product,
  unit,
  inventory,
  inventory_event,
  product_conversion,
  product_tag,
  product_tag_link,
  recipe,
  recipe_ingredient,
  recipe_step,
  recipe_tag,
  recipe_tag_link,
  meal_slot,
  meal_plan_entry,
})
