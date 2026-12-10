import { z } from "zod"

// Recipes, their ingredients and steps, and recipe tags. Ids are client-minted,
// so everything works offline. Length and range limits live only here (not in
// the database), so they can change without a migration. The database keeps
// the structural rules: product or name, one kind of unit, servings unless the
// recipe makes a product, and a product's own units only with that product.

export const RECIPE_LIMITS = {
  title: 200,
  description: 5000,
  notes: 5000,
  url: 2000,
  ingredientName: 100,
  unitText: 30,
  ingredientNote: 200,
  section: 100,
  stepText: 2000,
  minutes: 10_000,
  servings: 999,
} as const

const id = z.string().uuid()
// Optional text: blank becomes null, so clearing a field clears it.
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => (v === undefined ? undefined : v || null))
const minutes = z.number().int().min(0).max(RECIPE_LIMITS.minutes).nullish()
const amount = z.number().positive().finite().nullish()
const position = z.number().int().min(0)

const recipeFields = {
  title: z.string().trim().min(1).max(RECIPE_LIMITS.title),
  description: optionalText(RECIPE_LIMITS.description),
  servings: z.number().int().min(1).max(RECIPE_LIMITS.servings).nullish(),
  prepMinutes: minutes,
  cookMinutes: minutes,
  notes: optionalText(RECIPE_LIMITS.notes),
  imageUrl: optionalText(RECIPE_LIMITS.url),
  sourceUrl: optionalText(RECIPE_LIMITS.url),
  yieldsProductId: id.nullish(),
  yieldAmount: amount,
  yieldUnitId: id.nullish(),
}

export const newRecipeSchema = z.object({ id, ...recipeFields })
// A partial update: omitted fields are left as they are.
export const updateRecipeSchema = z.object({
  id,
  ...recipeFields,
  title: recipeFields.title.optional(),
})
export const recipeIdSchema = z.object({ id })

const ingredientFields = {
  productId: id.nullish(),
  name: optionalText(RECIPE_LIMITS.ingredientName),
  amount,
  unitId: id.nullish(),
  unitText: optionalText(RECIPE_LIMITS.unitText),
  note: optionalText(RECIPE_LIMITS.ingredientNote),
  section: optionalText(RECIPE_LIMITS.section),
  position: position.optional(),
}

export const newRecipeIngredientSchema = z.object({ id, recipeId: id, ...ingredientFields })
// recipeId can't change: moving an ingredient is a delete and a create.
export const updateRecipeIngredientSchema = z.object({ id, ...ingredientFields })
export const recipeIngredientIdSchema = z.object({ id })

const stepFields = {
  text: z.string().trim().min(1).max(RECIPE_LIMITS.stepText),
  section: optionalText(RECIPE_LIMITS.section),
  position: position.optional(),
}

export const newRecipeStepSchema = z.object({ id, recipeId: id, ...stepFields })
export const updateRecipeStepSchema = z.object({
  id,
  ...stepFields,
  text: stepFields.text.optional(),
})
export const recipeStepIdSchema = z.object({ id })

export const newRecipeTagLinkSchema = z.object({ id, recipeId: id, tagId: id })
