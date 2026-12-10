import { describe, expect, it } from "vitest"
import {
  emptyIngredient,
  emptyStep,
  parseAmount,
  planLines,
  type RecipeForm,
  recipeFormProblem,
  toRecipeForm,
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
