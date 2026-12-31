import {
  addDaysTo,
  amountText,
  byExpiry,
  expiryOf,
  type PantryItem,
  type PantryLot,
  totalText,
} from "./pantry-items"
import type { ProductDetailData } from "./product-detail"
import { BAG, BOX, JAR, SAMPLE_PRODUCTS } from "./product-samples"

// A sample pantry for the page stories. Not imported by the app.

export const PANTRY_TODAY = "2026-12-30"
export const PLACES = ["Fridge", "Freezer", "Cupboard", "Counter", "Garage"]
export const TAGS = ["Baking", "Dairy", "Frozen", "Fruit", "Meat", "Pasta night", "Vegetables"]

// [quantity, unit, place, days until it expires]
type Lot = [number, string, string, number | null]
function item(
  name: string,
  tags: string[],
  lots: Lot[],
  more: Partial<PantryItem> = {},
): PantryItem {
  const id = name.toLowerCase().replaceAll(" ", "-")
  return {
    id,
    name,
    tags,
    lots: lots.map(
      ([quantity, unit, place, days], index): PantryLot => ({
        id: `${id}-${index}`,
        quantity,
        unit,
        place,
        expiresOn: days === null ? null : addDaysTo(PANTRY_TODAY, days),
      }),
    ),
    ...more,
  }
}

export const SAMPLE_PANTRY: ReadonlyArray<PantryItem> = [
  item(
    "Bolognese sauce",
    ["Sauces", "Pasta night"],
    [
      [0.5, "jar", "Fridge", 3],
      [1, "jar", "Freezer", 28],
      [3, "jar", "Cupboard", 357],
    ],
    { brand: "Barilla", imageUrl: JAR, shelfLifeDays: 365 },
  ),
  item("Baby spinach", ["Vegetables"], [[1, "bag", "Fridge", 1]], {
    brand: "Earthbound Farm",
    imageUrl: BAG,
    shelfLifeDays: 6,
  }),
  item(
    "Sourdough loaf",
    ["Bakery"],
    [
      [0.5, "loaf", "Counter", 0],
      [1, "loaf", "Freezer", 60],
    ],
  ),
  item("Penne", ["Pasta night"], [[3, "box", "Cupboard", 640]], {
    brand: "Barilla",
    imageUrl: BOX,
  }),
  item(
    "Chicken thighs",
    ["Meat"],
    [
      [400, "g", "Fridge", 1],
      [800, "g", "Freezer", 90],
    ],
  ),
  item("Butter", ["Dairy", "Baking"], [[2, "stick", "Fridge", 24]], { brand: "Lactantia" }),
  item("Oat milk", ["Dairy"], [[2, "carton", "Fridge", 9]], { brand: "Oatly" }),
  item("Flour", ["Baking"], [[1.2, "kg", "Cupboard", 120]]),
  item("Dish soap", ["Cleaning"], [[1, "bottle", "Cupboard", null]], { isNonFood: true }),
  item("Eggs", ["Dairy"], [], { usual: { unit: "egg", place: "Fridge" }, shelfLifeDays: 21 }),
  item("Lemons", ["Fruit"], [], { usual: { unit: "lemon", place: "Counter" } }),
  item("Vanilla ice cream", ["Frozen"], [], { usual: { unit: "tub", place: "Freezer" } }),
]

// To see how the list holds up with hundreds of items.
export const SAMPLE_LONG_PANTRY: ReadonlyArray<PantryItem> = Array.from({ length: 25 }).flatMap(
  (_, round) =>
    SAMPLE_PANTRY.map((each) => ({
      ...each,
      id: `${each.id}-${round}`,
      name: `${each.name} ${round + 1}`,
      lots: each.lots.map((lot) => ({ ...lot, id: `${lot.id}-${round}` })),
    })),
)

// What the item's page shows about it. In the app this comes from its history,
// recipes and the meal plan.
export function sampleDetail(source: PantryItem): ProductDetailData {
  const full = source.name === "Bolognese sauce" ? SAMPLE_PRODUCTS.full : SAMPLE_PRODUCTS.nameOnly
  const lots = [...source.lots].sort(byExpiry)
  const first = expiryOf(lots[0]?.expiresOn, PANTRY_TODAY)
  return {
    ...full,
    name: source.name,
    brand: source.brand,
    tags: source.tags,
    isNonFood: source.isNonFood,
    imageUrl: source.imageUrl,
    shelfLifeDays: source.shelfLifeDays,
    stock: {
      total: totalText(source),
      useFirst: first ? { ...first, location: lots[0]?.place } : null,
      lots: lots.map((lot) => ({
        id: lot.id,
        amount: amountText(lot.quantity, lot.unit),
        location: lot.place,
        expires: expiryOf(lot.expiresOn, PANTRY_TODAY),
        addedBy: "Maya",
      })),
    },
  }
}
