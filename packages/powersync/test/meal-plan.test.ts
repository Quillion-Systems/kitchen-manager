import { describe, expect, it } from "vitest"
import {
  addDays,
  dayGroups,
  emptyPlanEntryForm,
  isGone,
  type MealSlotRow,
  mainEntry,
  nextEmptySlot,
  planDate,
  planDateLabel,
  planEntryDetail,
  planEntryProblem,
  slotFor,
  slotNameProblem,
  weekDates,
  weekStart,
} from "../src/meal-plan"

const slots: MealSlotRow[] = [
  { id: "b", name: "Breakfast", position: 0 },
  { id: "d", name: "Dinner", position: 1 },
]

const entry = (
  name: string,
  slot_id: string | null,
  slot_name: string | null = null,
  owner_id: string | null = null,
) => ({ name, slot_id, slot_name, owner_id })

describe("dates", () => {
  it("adds days across months, years and daylight saving", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01")
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28")
    expect(addDays("2026-03-07", 2)).toBe("2026-03-09")
    expect(addDays("2026-11-01", 1)).toBe("2026-11-02")
  })

  it("starts weeks on Monday", () => {
    expect(weekStart("2026-12-14")).toBe("2026-12-14") // a Monday
    expect(weekStart("2026-12-17")).toBe("2026-12-14")
    expect(weekStart("2026-12-20")).toBe("2026-12-14") // Sunday
    expect(weekStart("2027-01-01")).toBe("2026-12-28")
    expect(weekDates("2026-12-28")).toEqual([
      "2026-12-28",
      "2026-12-29",
      "2026-12-30",
      "2026-12-31",
      "2027-01-01",
      "2027-01-02",
      "2027-01-03",
    ])
  })

  it("reads today from the device's own calendar", () => {
    expect(planDate(new Date(2026, 11, 14, 23, 30))).toBe("2026-12-14")
    expect(planDate(new Date(2026, 11, 15, 0, 5))).toBe("2026-12-15")
  })
})

describe("laying out a day", () => {
  it("puts entries under their slots, with Other last", () => {
    const groups = dayGroups(
      [entry("Toast", "b"), entry("Pasta", "d"), entry("Cake", null), entry("Gone", "deleted")],
      slots,
    )
    expect(groups.map((g) => [g.label, g.entries.map((e) => e.name)])).toEqual([
      ["Breakfast", ["Toast"]],
      ["Dinner", ["Pasta"]],
      ["Other", ["Cake", "Gone"]],
    ])
  })

  it("shows every slot and Other even when empty", () => {
    expect(dayGroups([], slots).map((g) => g.label)).toEqual(["Breakfast", "Dinner", "Other"])
  })

  it("is one list with no heading when there are no slots", () => {
    const groups = dayGroups([entry("Toast", "b"), entry("Cake", null)], [])
    expect(groups).toEqual([{ slot: null, label: null, entries: expect.any(Array) }])
    expect(groups[0]?.entries).toHaveLength(2)
  })

  it("matches personal entries from another household by slot name", () => {
    expect(slotFor(entry("Curry", "elsewhere", "dinner", "me"), slots)).toBe("d")
    expect(slotFor(entry("Curry", "elsewhere", "Tea", "me"), slots)).toBeNull()
    // The household plan only goes by the slot itself.
    expect(slotFor(entry("Curry", "elsewhere", "Dinner"), slots)).toBeNull()
  })
})

describe("validation", () => {
  it("checks slot names", () => {
    expect(slotNameProblem("  ", slots)).toMatch(/name/)
    expect(slotNameProblem("dinner", slots)).toMatch(/already a meal called "Dinner"/)
    expect(slotNameProblem("Dinner", slots, "d")).toBeNull()
    expect(slotNameProblem("other", slots)).toMatch(/Other/)
    expect(slotNameProblem("Brunch", slots)).toBeNull()
  })

  it("checks entries", () => {
    expect(planEntryProblem(emptyPlanEntryForm("recipe"))).toMatch(/recipe/)
    expect(planEntryProblem(emptyPlanEntryForm("product"))).toMatch(/product/)
    expect(planEntryProblem(emptyPlanEntryForm("note"))).toMatch(/Leftovers/)
    expect(planEntryProblem({ ...emptyPlanEntryForm("note"), text: "Leftovers" })).toBeNull()
    const recipe = { ...emptyPlanEntryForm("recipe"), recipeId: "r" }
    expect(planEntryProblem({ ...recipe, servings: "2" })).toBeNull()
    expect(planEntryProblem({ ...recipe, servings: "1.5" })).toMatch(/whole number/)
    const product = { ...emptyPlanEntryForm("product"), productId: "p" }
    expect(planEntryProblem({ ...product, amount: "1/2" })).toBeNull()
    expect(planEntryProblem({ ...product, amount: "lots" })).toMatch(/Amount/)
  })
})

describe("showing a day", () => {
  it("suggests the first empty slot", () => {
    expect(nextEmptySlot(dayGroups([entry("Oats", "b")], slots))?.id).toBe("d")
    expect(nextEmptySlot(dayGroups([entry("Oats", "b"), entry("Soup", "d")], slots))).toBeNull()
    expect(nextEmptySlot(dayGroups([], []))).toBeNull()
  })

  it("leads with dinner, then whatever comes first", () => {
    const oats = entry("Oats", "b")
    const soup = entry("Soup", "d")
    expect(mainEntry(dayGroups([oats, soup], slots))).toBe(soup)
    expect(mainEntry(dayGroups([oats], slots))).toBe(oats)
    expect(mainEntry(dayGroups([], slots))).toBeNull()
  })

  it("labels the calendar date, whatever the time zone", () => {
    expect(planDateLabel("2026-12-30", "number")).toContain("30")
  })
})

describe("planEntryDetail", () => {
  const none = { recipe_id: null, product_id: null, servings: null, amount: null, unit_label: null }

  it("shows servings and amounts", () => {
    const recipe = { ...none, kind: "recipe" as const, recipe_id: "r" }
    expect(planEntryDetail({ ...recipe, servings: 1 })).toBe("1 serving")
    expect(planEntryDetail({ ...recipe, servings: 4 })).toBe("4 servings")
    expect(planEntryDetail(recipe)).toBeNull()
    const product = { ...none, kind: "product" as const, product_id: "p" }
    expect(planEntryDetail({ ...product, amount: 0.5, unit_label: "cup" })).toBe("0.5 cup")
    expect(planEntryDetail({ ...product, amount: 2 })).toBe("2")
    expect(planEntryDetail(product)).toBeNull()
  })

  it("says when the recipe or product is gone", () => {
    const gone = { ...none, kind: "note" as const, recipe_id: "r", servings: 4 }
    expect(isGone(gone)).toBe(true)
    expect(planEntryDetail(gone)).toBe("No longer in your recipes")
    expect(isGone({ ...none, kind: "note" })).toBe(false)
    expect(planEntryDetail({ ...none, kind: "note" })).toBeNull()
  })
})
