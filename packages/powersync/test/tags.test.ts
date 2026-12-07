import { describe, expect, it } from "vitest"
import {
  addTagName,
  matchesTags,
  type TagLinkRow,
  tagsByProduct,
  tagsInUse,
  toggleTag,
} from "../src/tags"

const links: TagLinkRow[] = [
  { product_id: "cola", tag_id: "soda", name: "Soda" },
  { product_id: "cola", tag_id: "drinks", name: "Drinks" },
  { product_id: "brie", tag_id: "cheese", name: "Cheese" },
  { product_id: "gone", tag_id: "frozen", name: "Frozen" },
]

describe("tag filtering", () => {
  it("groups tags by product", () => {
    expect(
      tagsByProduct(links)
        .get("cola")
        ?.map((t) => t.name),
    ).toEqual(["Soda", "Drinks"])
  })

  it("offers only tags on the listed products, alphabetically", () => {
    expect(tagsInUse(links, ["cola", "brie"]).map((t) => t.name)).toEqual([
      "Cheese",
      "Drinks",
      "Soda",
    ])
  })

  it("matches any picked tag; nothing picked matches everything", () => {
    const byProduct = tagsByProduct(links)
    const picked = new Set(["soda", "cheese"])
    expect(matchesTags(byProduct.get("cola"), picked)).toBe(true)
    expect(matchesTags(byProduct.get("brie"), picked)).toBe(true)
    expect(matchesTags(byProduct.get("untagged"), picked)).toBe(false)
    expect(matchesTags(byProduct.get("untagged"), new Set())).toBe(true)
  })

  it("toggles a tag in the selection", () => {
    const on = toggleTag(new Set(), "soda")
    expect([...on]).toEqual(["soda"])
    expect([...toggleTag(on, "soda")]).toEqual([])
  })
})

describe("addTagName", () => {
  it("trims and skips blanks and case-insensitive repeats", () => {
    expect(addTagName(["Soda"], "  Cheese ")).toEqual(["Soda", "Cheese"])
    expect(addTagName(["Soda"], "soda")).toEqual(["Soda"])
    expect(addTagName(["Soda"], "   ")).toEqual(["Soda"])
  })
})
