import { describe, expect, it } from "vitest"
import { amountLeft } from "../src/history"
import { type GraphConversion, type GraphUnit, makeConverter } from "../src/product-units"

const units: GraphUnit[] = [
  { id: "g", abbreviation: "g", category: "mass", to_base_factor: "1", product_id: null },
  { id: "kg", abbreviation: "kg", category: "mass", to_base_factor: "1000", product_id: null },
  { id: "cup", abbreviation: "cup", category: "volume", to_base_factor: "236.6", product_id: null },
  {
    id: "bag",
    abbreviation: "Big bag",
    category: "product",
    to_base_factor: "1",
    product_id: "rice",
  },
]
const conversions: GraphConversion[] = [
  { product_id: "rice", from_unit_id: "bag", amount: 1, to_unit_id: "kg" },
]
const { convert } = makeConverter(units, conversions, "rice")
const bag = { qty: "1.0000000000", unit_id: "bag" }
const used = (qty: number, unit_id: string) => ({ kind: "used", qty: String(qty), unit_id })

describe("amountLeft", () => {
  it("subtracts uses in any connected unit from what was bought", () => {
    const result = amountLeft(bag, [used(200, "g"), used(0.1, "kg")], convert)
    expect(result.left).toBeCloseTo(0.7)
    expect(result).toMatchObject({ uncounted: 0, finished: false })
  })

  it("adds corrections and subtracts waste", () => {
    const result = amountLeft(
      bag,
      [
        { kind: "wasted", qty: "0.5", unit_id: "bag" },
        { kind: "adjusted", qty: "250", unit_id: "g" },
      ],
      convert,
    )
    expect(result.left).toBeCloseTo(0.75)
  })

  it("keeps entries it can't convert aside instead of guessing", () => {
    const result = amountLeft(bag, [used(2, "cup"), used(500, "g")], convert)
    expect(result.left).toBeCloseTo(0.5)
    expect(result.uncounted).toBe(1)
    // Once "1 cup = 185 g" exists, the same history counts it.
    const withCup = makeConverter(
      units,
      [...conversions, { product_id: "rice", from_unit_id: "cup", amount: 185, to_unit_id: "g" }],
      "rice",
    )
    const fixed = amountLeft(bag, [used(2, "cup"), used(500, "g")], withCup.convert)
    expect(fixed.left).toBeCloseTo(0.13)
    expect(fixed.uncounted).toBe(0)
  })

  it("is finished at zero, and never shows less than zero", () => {
    expect(amountLeft(bag, [used(1000, "g")], convert)).toMatchObject({ left: 0, finished: true })
    expect(amountLeft(bag, [used(3, "bag")], convert)).toMatchObject({ left: 0, finished: true })
    // Floating-point leftovers from conversions count as none.
    const thirds = [used(1 / 3, "bag"), used(1 / 3, "bag"), used(1 / 3, "bag")]
    expect(amountLeft(bag, thirds, convert).finished).toBe(true)
  })
})

describe("showing a named unit's amount", () => {
  it("uses g under a kilo even when the conversion is in kg", () => {
    expect(makeConverter(units, conversions, "rice").inStandardUnit(0.8, "bag")).toEqual({
      amount: 800,
      abbreviation: "g",
    })
  })
})
