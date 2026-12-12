import { z } from "zod"

// Meal slots and meal plan entries. Ids are client-minted, so everything works
// offline. Length and range limits live only here (not in the database), so
// they can change without a migration. The database keeps the structural
// rules: one plan per entry, recipe or product (not both), unique slot names,
// and a product's own units only with that product.

export const MEAL_PLAN_LIMITS = {
  slotName: 50,
  // The saved recipe title / product name, or the note's text.
  name: 200,
  unitName: 100,
  servings: 999,
} as const

const id = z.string().uuid()
const position = z.number().int().min(0)
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => (v === undefined ? undefined : v || null))

// A calendar date, "2026-12-14". Real dates only: no February 30th.
export const planDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const d = new Date(`${value}T00:00:00Z`)
    return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(value)
  }, "Not a real date")

const slotName = z.string().trim().min(1).max(MEAL_PLAN_LIMITS.slotName)

export const newMealSlotSchema = z.object({ id, name: slotName, position: position.optional() })
// A partial update: rename, reorder, or both.
export const updateMealSlotSchema = z.object({
  id,
  name: slotName.optional(),
  position: position.optional(),
})
export const mealSlotIdSchema = z.object({ id })

const entryFields = {
  date: planDateSchema,
  // None means the day's "Other" group.
  slotId: id.nullish(),
  slotName: optionalText(MEAL_PLAN_LIMITS.slotName),
  position: position.optional(),
  recipeId: id.nullish(),
  productId: id.nullish(),
  name: z.string().trim().min(1).max(MEAL_PLAN_LIMITS.name),
  servings: z.number().int().min(1).max(MEAL_PLAN_LIMITS.servings).nullish(),
  amount: z.number().positive().finite().nullish(),
  unitId: id.nullish(),
  unitName: optionalText(MEAL_PLAN_LIMITS.unitName),
}

// `personal` picks the plan: the signed-in person's own, or their household's.
// It can't change afterwards (moving between plans is delete and add).
export const newMealPlanEntrySchema = z.object({ id, personal: z.boolean(), ...entryFields })
export const updateMealPlanEntrySchema = z.object({
  id,
  ...entryFields,
  date: entryFields.date.optional(),
  name: entryFields.name.optional(),
})
export const mealPlanEntryIdSchema = z.object({ id })
