import { describe, expect, it } from "vitest"
import { type GraphConversion, type GraphUnit, makeConverter } from "../src/product-units"

const standard = (id: string, category: string, factor: number): GraphUnit => ({
  id,
  abbreviation: id,
  category,
  to_base_factor: String(factor),
  product_id: null,
})
const named = (id: string, productId: string): GraphUnit => ({
  id,
  abbreviation: id,
  category: "product",
  to_base_factor: "1",
  product_id: productId,
})
const row = (productId: string, from: string, amount: number, to: string): GraphConversion => ({
  product_id: productId,
  from_unit_id: from,
  amount,
  to_unit_id: to,
})

const units = [
  standard("g", "mass", 1),
  standard("kg", "mass", 1000),
  standard("mL", "volume", 1),
  standard("L", "volume", 1000),
  standard("cup", "volume", 236.5882365),
  standard("ea", "count", 1),
  named("bottle", "beer"),
  named("case", "beer"),
  named("bag", "rice"),
]
const conversions = [
  row("beer", "bottle", 355, "mL"),
  row("beer", "case", 24, "bottle"),
  row("beer", "mL", 1.01, "g"),
  row("rice", "bag", 2, "kg"),
  row("rice", "cup", 185, "g"),
]

describe("makeConverter", () => {
  it("converts standard units in one category without any rows", () => {
    expect(makeConverter(units, [], "x").convert(2.5, "kg", "g")).toBe(2500)
  })

  it("chains named units through standard units and other named units", () => {
    const beer = makeConverter(units, conversions, "beer")
    expect(beer.convert(1, "case", "L")).toBeCloseTo(8.52)
    expect(beer.convert(710, "mL", "bottle")).toBeCloseTo(2)
    expect(beer.convert(1, "bottle", "g")).toBeCloseTo(358.55)
  })

  it("uses only the product's own conversions", () => {
    const rice = makeConverter(units, conversions, "rice")
    expect(rice.convert(1, "bag", "cup")).toBeCloseTo(2000 / 185)
    expect(rice.convert(1, "case", "L")).toBeNull()
    expect(rice.convert(1, "bag", "ea")).toBeNull()
  })

  it("finds the nearest standard unit for a named unit, sized g/kg or mL/L", () => {
    const beer = makeConverter(units, conversions, "beer")
    expect(beer.inStandardUnit(2, "bottle")).toEqual({ amount: 710, abbreviation: "mL" })
    const kase = beer.inStandardUnit(1, "case")
    expect(kase?.abbreviation).toBe("L")
    expect(kase?.amount).toBeCloseTo(8.52)
    expect(beer.inStandardUnit(1, "g")).toBeNull()
    expect(makeConverter(units, [], "beer").inStandardUnit(1, "bottle")).toBeNull()
  })
})
