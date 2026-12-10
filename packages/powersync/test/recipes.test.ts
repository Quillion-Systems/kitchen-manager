import { describe, expect, it } from "vitest"
import {
  emptyIngredient,
  emptyStep,
  fromSectionRows,
  moveItem,
  parseAmount,
  planLines,
  type RecipeForm,
  recipeFormProblem,
  sameRecipeForm,
  toRecipeForm,
  toSectionRows,
} from "../src/recipes"

const form = (changes: Partial<RecipeForm> = {}): RecipeForm => ({
  ...toRecipeForm(),
  title: "Toast",
  ...changes,
})

describe("parseAmount", () => {
  it("reads decimals, decimal commas and fractions", () => {
    expect(parseAmount("2")).toBe(2)
    expect(parseAmount("1,5")).toBe(1.5)
    expect(parseAmount("1/2")).toBe(0.5)
    expect(parseAmount("1 1/2")).toBe(1.5)
    expect(parseAmount("  ")).toBeNull()
    expect(parseAmount("1,000")).toBeNaN()
    expect(parseAmount("a pinch")).toBeNaN()
    expect(parseAmount("1/0")).toBeNaN()
  })
})

describe("recipeFormProblem", () => {
  it("needs a title, and servings unless the recipe makes a product", () => {
    expect(recipeFormProblem(form())).toBeNull()
    expect(recipeFormProblem(form({ title: "  " }))).toBe("Title is required.")
    expect(recipeFormProblem(form({ servings: "" }))).toMatch(/Servings is required/)
    expect(recipeFormProblem(form({ servings: "", yieldsProductId: "dough" }))).toBeNull()
    expect(recipeFormProblem(form({ servings: "0" }))).toMatch(/Servings must be/)
  })

  it("checks amounts, times and lengths, ignoring blank lines", () => {
    const line = { ...emptyIngredient(), name: "Flour", amount: "lots" }
    expect(recipeFormProblem(form({ ingredients: [line] }))).toMatch(/Ingredient 1's amount/)
    expect(
      recipeFormProblem(form({ ingredients: [emptyIngredient()], steps: [emptyStep()] })),
    ).toBeNull()
    expect(recipeFormProblem(form({ prepMinutes: "1.5" }))).toMatch(/Prep time/)
    expect(recipeFormProblem(form({ title: "x".repeat(201) }))).toMatch(/200 characters/)
  })
})

describe("planLines", () => {
  const stored = [
    { id: "a", name: "Flour", position: 0 },
    { id: "b", name: "Water", position: 1 },
    { id: "c", name: "Salt", position: 2 },
  ]

  it("inserts new lines, removes dropped ones, and updates only what changed", () => {
    const plan = planLines(stored, [
      { id: "c", values: { name: "Salt", position: 0 } },
      { id: "a", values: { name: "Flour", position: 1 } },
      { id: null, values: { name: "Yeast", position: 2 } },
    ])
    expect(plan.insert).toEqual([{ name: "Yeast", position: 2 }])
    expect(plan.remove).toEqual(["b"])
    expect(plan.update).toEqual([
      { id: "c", changes: { position: 0 } },
      { id: "a", changes: { position: 1 } },
    ])
  })

  it("does nothing for an unchanged list", () => {
    const plan = planLines(
      stored,
      stored.map(({ id, ...values }) => ({ id, values })),
    )
    expect(plan).toEqual({ insert: [], update: [], remove: [] })
  })
})

describe("section rows", () => {
  const line = (name: string, section: string) => ({ ...emptyIngredient(), name, section })

  it("puts a heading before each run of lines with a section, and back", () => {
    const lines = [line("Pasta", ""), line("Tomatoes", "Sauce"), line("Garlic", "Sauce")]
    const rows = toSectionRows(lines)
    expect(rows.map((r) => (r.type === "heading" ? `# ${r.text}` : r.line.name))).toEqual([
      "Pasta",
      "# Sauce",
      "Tomatoes",
      "Garlic",
    ])
    expect(fromSectionRows(rows)).toEqual(lines)
  })

  it("gives lines the heading above them after a move", () => {
    const rows = toSectionRows([line("Pasta", ""), line("Tomatoes", "Sauce")])
    // Move Pasta below the heading.
    const moved = moveItem(rows, 0, 1)
    expect(fromSectionRows(moved).map((l) => [l.name, l.section])).toEqual([
      ["Pasta", "Sauce"],
      ["Tomatoes", "Sauce"],
    ])
  })

  it("moveItem ignores moves past either end", () => {
    expect(moveItem([1, 2, 3], 0, -1)).toEqual([1, 2, 3])
    expect(moveItem([1, 2, 3], 2, 1)).toEqual([1, 2, 3])
    expect(moveItem([1, 2, 3], 1, 1)).toEqual([1, 3, 2])
  })
})

describe("sameRecipeForm", () => {
  it("ignores blank lines but not real changes", () => {
    const base = form()
    expect(
      sameRecipeForm(base, { ...base, ingredients: [emptyIngredient()], steps: [emptyStep()] }),
    ).toBe(true)
    expect(sameRecipeForm(base, { ...base, title: "Jam" })).toBe(false)
  })
})
