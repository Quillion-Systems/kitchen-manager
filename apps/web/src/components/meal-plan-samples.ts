import {
  addDays,
  type MealSlotRow,
  type PlanEntryRow,
  weekDates,
  weekStart,
} from "@kitchen-manager/powersync"
import type { MealPlanChoices } from "./meal-plan-add"

// Made-up meal plan for stories, in the shape the app's own queries return.
// Today is fixed so a story looks the same whenever it's opened.

export const SAMPLE_TODAY = "2026-12-30" // a Wednesday
const [MON, TUE, WED, THU, FRI, SAT] = weekDates(weekStart(SAMPLE_TODAY)) as [
  string,
  string,
  string,
  string,
  string,
  string,
  string,
]
const NEXT_WED = addDays(WED, 7)

export const SAMPLE_SLOTS: MealSlotRow[] = ["Breakfast", "Lunch", "Dinner", "Snack"].map(
  (name, position) => ({ id: name.toLowerCase(), name, position }),
)

// A flat drawing of a plate, standing in for a photo.
const picture = (table: string, food: string, garnish: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 56 56"><rect width="56" height="56" fill="${table}"/><circle cx="28" cy="28" r="21" fill="#f9f7ef"/><circle cx="28" cy="28" r="15" fill="${food}"/><circle cx="23" cy="24" r="3" fill="${garnish}"/><circle cx="33" cy="27" r="3" fill="${garnish}"/><circle cx="26" cy="33" r="3" fill="${garnish}"/></svg>`,
  )}`

const RECIPES = [
  { title: "Lentil soup", servings: 6, image: picture("#6e9a2e", "#b7791f", "#d5e4b5") },
  { title: "Chicken tikka masala", servings: 4, image: picture("#4e6b55", "#a8462a", "#f4e3c8") },
  { title: "Overnight oats", servings: 2, image: null },
  { title: "Mushroom risotto", servings: 4, image: picture("#7c2e17", "#eae5d3", "#6b4413") },
  { title: "Sheet-pan salmon", servings: 2, image: picture("#1f3a26", "#f2a98e", "#6e9a2e") },
  { title: "Black bean tacos", servings: 4, image: null },
  { title: "Tomato pasta", servings: 4, image: picture("#bfc9a8", "#f4e3c8", "#a8462a") },
  { title: "Greek salad", servings: 1, image: picture("#b7791f", "#c8daa2", "#a8462a") },
]
const PRODUCTS = ["Greek yogurt", "Granola", "Sourdough bread", "Eggs", "Hummus", "Carrots"]
const UNITS = ["cup", "tbsp", "g", "ml", "slice"]
const toId = (name: string) => name.toLowerCase().replaceAll(" ", "-")

export const SAMPLE_CHOICES: MealPlanChoices = {
  recipes: RECIPES.map((r) => ({ id: toId(r.title), title: r.title, servings: r.servings })),
  products: PRODUCTS.map((name) => ({ id: toId(name), name })),
  unitsFor: () => UNITS.map((unit) => ({ value: unit, label: unit })),
}

// One entry. Its kind comes from what it links to, as in the app's query.
export function sampleEntry(
  date: string,
  slot: string | null,
  display_name: string,
  details: Partial<PlanEntryRow> = {},
): PlanEntryRow {
  const recipe = RECIPES.find((r) => r.title === display_name)
  const product = PRODUCTS.includes(display_name)
  return {
    id: `${date}-${slot ?? "other"}-${toId(display_name)}`,
    owner_id: null,
    date,
    slot_id: slot,
    slot_name: slot,
    position: 0,
    recipe_id: recipe ? toId(recipe.title) : null,
    product_id: product ? toId(display_name) : null,
    name: display_name,
    servings: recipe?.servings ?? null,
    amount: null,
    unit_id: null,
    unit_name: null,
    kind: recipe ? "recipe" : product ? "product" : "note",
    display_name,
    unit_label: null,
    recipe_servings: recipe?.servings ?? null,
    image_url: recipe?.image ?? null,
    ...details,
  }
}

export const SAMPLE_HOUSEHOLD: PlanEntryRow[] = [
  sampleEntry(MON, "breakfast", "Overnight oats"),
  sampleEntry(MON, "dinner", "Black bean tacos"),
  sampleEntry(TUE, "lunch", "Leftovers"),
  sampleEntry(TUE, "dinner", "Mushroom risotto"),
  sampleEntry(WED, "breakfast", "Greek yogurt", { amount: 1, unit_label: "cup" }),
  sampleEntry(WED, "breakfast", "Granola", { amount: 0.5, unit_label: "cup" }),
  sampleEntry(WED, "lunch", "Lentil soup", { servings: 2 }),
  sampleEntry(WED, "dinner", "Chicken tikka masala"),
  sampleEntry(WED, "dinner", "Sourdough bread", { amount: 2, unit_label: "slices" }),
  sampleEntry(WED, null, "Defrost the salmon"),
  sampleEntry(THU, "dinner", "Sheet-pan salmon"),
  sampleEntry(THU, "snack", "Hummus"),
  sampleEntry(FRI, "dinner", "Dinner at Sam's parents"),
  // Its recipe has since been deleted.
  sampleEntry(SAT, "dinner", "Grandma's stew", { recipe_id: "deleted" }),
  sampleEntry(NEXT_WED, "dinner", "Tomato pasta"),
]

export const SAMPLE_PERSONAL: PlanEntryRow[] = [
  sampleEntry(TUE, "lunch", "Greek salad", { owner_id: "me" }),
  sampleEntry(WED, "breakfast", "Eggs", { owner_id: "me", amount: 2 }),
  sampleEntry(WED, "lunch", "Lunch with Priya", { owner_id: "me" }),
]

// Every meal of every day filled, some of it with long names.
export const SAMPLE_FULL_WEEK: PlanEntryRow[] = weekDates(MON).flatMap((date, day) => [
  sampleEntry(date, "breakfast", "Overnight oats"),
  sampleEntry(date, "breakfast", "Greek yogurt", { amount: 1.5, unit_label: "cup" }),
  sampleEntry(date, "lunch", day % 2 ? "Leftovers from the big Sunday roast" : "Lentil soup"),
  sampleEntry(date, "dinner", RECIPES[(day + 3) % RECIPES.length]?.title ?? "Tomato pasta"),
  sampleEntry(date, "dinner", "Sourdough bread", { amount: 2, unit_label: "slices" }),
  sampleEntry(date, "snack", "Carrots", { amount: 2 }),
  ...(day % 3 ? [] : [sampleEntry(date, null, "Prep tomorrow's lunch")]),
])
