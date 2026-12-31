import { describe, expect, it } from "vitest"
import type { InventoryListRow } from "../src/inventory"
import { NO_PLACE, pantryItems, unitWordsFor } from "../src/pantry"

const product = (id: string, name: string) => ({
  id,
  name,
  brand_name: null,
  barcode: null,
  is_non_food: null,
  shelf_life_days: 7,
  opened_shelf_life_days: null,
  created_at: "2026-12-01T00:00:00Z",
})
const lot = (id: string, productId: string, extra: Partial<InventoryListRow> = {}) =>
  ({
    id,
    product_id: productId,
    qty: "2",
    unit_id: "u-l",
    unit_abbrev: "L",
    unit_category: "volume",
    location_name: "Fridge",
    expires_at: "2027-01-05T00:00:00.000Z",
    created_at: "2026-12-20T00:00:00Z",
    ...extra,
  }) as InventoryListRow
const left = (n: number) => ({ left: n, uncounted: 0, finished: n < 1e-6 })

describe("pantryItems", () => {
  it("lists every product, in stock or out, with what's left of each purchase", () => {
    const items = pantryItems(
      [product("milk", "Milk"), product("rice", "Rice")],
      [
        { row: lot("a", "milk"), amount: left(1.5) },
        {
          row: lot("b", "milk", { location_name: null, created_at: "2026-12-28T00:00:00Z" }),
          amount: left(0),
        },
      ],
      new Map([["milk", [{ id: "t", name: "Dairy" }]]]),
    )
    const [milk, rice] = items
    expect(milk?.tags).toEqual(["Dairy"])
    // A used-up purchase drops out.
    expect(milk?.lots).toEqual([
      { id: "a", quantity: 1.5, unit: "L", place: "Fridge", expiresOn: "2027-01-05" },
    ])
    // The add form starts from the newest purchase, used up or not.
    expect(milk?.usual).toEqual({ unit: "L", place: NO_PLACE })
    expect(rice?.lots).toEqual([])
    expect(rice?.usual).toBeUndefined()
  })

  it("calls the count unit each", () => {
    const [eggs] = pantryItems(
      [product("eggs", "Eggs")],
      [{ row: lot("e", "eggs", { unit_abbrev: "ea", unit_category: "count" }), amount: left(6) }],
      new Map(),
    )
    expect(eggs?.lots[0]?.unit).toBe("each")
  })
})

describe("unitWordsFor", () => {
  it("offers a product its own units and the standard ones", () => {
    const units = [
      { id: "jar", word: "jar", productId: "jam" },
      { id: "bag", word: "bag", productId: "rice" },
      { id: "g", word: "g", productId: null },
    ]
    expect(unitWordsFor(units, "jam").map((u) => u.word)).toEqual(["jar", "g"])
    expect(unitWordsFor(units, null).map((u) => u.word)).toEqual(["g"])
  })
})
