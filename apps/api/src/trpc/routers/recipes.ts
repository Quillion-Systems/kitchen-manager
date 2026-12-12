import { TRPCError } from "@trpc/server"
import { and, eq, isNull, type SQL, sql } from "drizzle-orm"
import { product } from "../../db/product"
import { recipe, recipeIngredient, recipeStep } from "../../db/recipe"
import { unit } from "../../db/unit"
import {
  newRecipeIngredientSchema,
  newRecipeSchema,
  newRecipeStepSchema,
  newRecipeTagLinkSchema,
  recipeIdSchema,
  recipeIngredientIdSchema,
  recipeStepIdSchema,
  updateRecipeIngredientSchema,
  updateRecipeSchema,
  updateRecipeStepSchema,
} from "../../domain"
import type { Context } from "../context"
import { householdProcedure, router } from "../init"
import {
  detachPlannedProduct,
  detachPlannedRecipe,
  detachPlannedUnit,
  refreshPlannedName,
} from "./meal-plan"
import { tagsRouter } from "./tags"

type Db = Context["db"]
type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0]
type Ctx = { db: Db; householdId: string }

// Recipes are saved from a device as rows (the recipe, then each ingredient,
// step and tag link), uploaded one by one. Every write is idempotent on the
// client-minted id, so a retried upload succeeds. An error here drops the
// device's whole save (see the connector), so races with other devices (a
// product or unit deleted meanwhile) are absorbed, not refused.

// Drizzle wraps driver errors, so the Postgres code lives on `cause`.
function pgCode(err: unknown) {
  const { code, cause } = (err ?? {}) as { code?: string; cause?: { code?: string } }
  return cause?.code ?? code
}

const bad = (message: string) => new TRPCError({ code: "BAD_REQUEST", message })

// A check constraint or the unit trigger refused the row.
function checkError(err: unknown, message: string): never {
  if (pgCode(err) === "23514") throw bad(message)
  throw err
}

// One of this household's products, deleted or not.
async function findProduct(db: Db | Tx, householdId: string, id: string) {
  const [row] = await db
    .select({ id: product.id, name: product.name, deletedAt: product.deletedAt })
    .from(product)
    .where(and(eq(product.id, id), eq(product.householdId, householdId)))
  return row
}

// A unit usable in this household: a standard unit or one of its products' own.
async function findUnit(db: Db | Tx, householdId: string, id: string) {
  const [row] = await db
    .select({
      id: unit.id,
      name: unit.name,
      productId: unit.productId,
      householdId: unit.householdId,
    })
    .from(unit)
    .where(eq(unit.id, id))
  if (!row || (row.productId !== null && row.householdId !== householdId)) return undefined
  return row
}

async function ownRecipe(db: Db | Tx, householdId: string, id: string) {
  const [row] = await db
    .select({ id: recipe.id })
    .from(recipe)
    .where(and(eq(recipe.id, id), eq(recipe.householdId, householdId)))
  if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Unknown recipe" })
}

type RecipeInput = {
  servings?: number | null
  yieldsProductId?: string | null
  yieldAmount?: number | null
  yieldUnitId?: string | null
}

// What a recipe makes. A product deleted meanwhile is dropped as the yield
// (devices can't show it), and the recipe falls back to servings, 1 if it had
// none. A product's own unit must be that product's.
async function resolveYield(ctx: Ctx, input: RecipeInput, servingsFallback: number | SQL) {
  const fields: Omit<RecipeInput, "servings"> & { servings?: number | null | SQL } = {
    yieldsProductId: input.yieldsProductId,
    yieldAmount: input.yieldAmount,
    yieldUnitId: input.yieldUnitId,
    servings: input.servings,
  }
  if (input.yieldsProductId) {
    const made = await findProduct(ctx.db, ctx.householdId, input.yieldsProductId)
    if (!made) throw bad("Unknown product")
    if (made.deletedAt) {
      fields.yieldsProductId = null
      fields.yieldAmount = null
      fields.yieldUnitId = null
      fields.servings = input.servings ?? servingsFallback
      return fields
    }
  }
  if (input.yieldUnitId) {
    const found = await findUnit(ctx.db, ctx.householdId, input.yieldUnitId)
    // A unit deleted meanwhile: keep the amount as a plain count.
    if (!found) fields.yieldUnitId = null
  }
  return fields
}

const SERVINGS_MESSAGE =
  "A recipe needs servings unless it makes a product, and its amount and unit need the product"

type IngredientInput = {
  productId?: string | null
  name?: string | null
  unitId?: string | null
  unitText?: string | null
}

// Checks an ingredient's product and unit, given the values it will have once
// saved (`current` fills in what a partial update leaves out). A product
// deleted meanwhile becomes a plain name, and its own unit becomes text, so
// the line still reads the same.
async function resolveIngredient(ctx: Ctx, input: IngredientInput, current?: IngredientInput) {
  const pick = <K extends keyof IngredientInput>(key: K) =>
    input[key] !== undefined ? input[key] : (current?.[key] ?? null)
  let productId = pick("productId")
  let name = pick("name")
  let unitId = pick("unitId")
  let unitText = pick("unitText")

  if (productId) {
    const found = await findProduct(ctx.db, ctx.householdId, productId)
    if (!found) throw bad("Unknown product")
    if (found.deletedAt) {
      name = found.name
      if (unitId) {
        const u = await findUnit(ctx.db, ctx.householdId, unitId)
        if (u?.productId === productId) {
          unitText = u.name
          unitId = null
        }
      }
      productId = null
    }
  }
  if (Boolean(productId) === Boolean(name)) {
    throw bad("An ingredient is either a product or a name")
  }
  if (unitId) {
    const u = await findUnit(ctx.db, ctx.householdId, unitId)
    if (!u) unitId = null
    else if (u.productId !== null && u.productId !== productId) {
      throw bad("A product's own unit can only be used with that product")
    }
  }
  if (unitId && unitText) throw bad("An ingredient has one unit")
  return { productId, name, unitId, unitText }
}

const recipeTagsRouter = tagsRouter(
  { tag: "recipe_tag", link: "recipe_tag_link", item: "recipe", itemColumn: "recipe_id" },
  newRecipeTagLinkSchema,
  (input) => input.recipeId,
)

export { recipeTagsRouter }

export const recipesRouter = router({
  create: householdProcedure.input(newRecipeSchema).mutation(async ({ ctx, input }) => {
    const { id, ...rest } = input
    const set = { ...rest, ...(await resolveYield(ctx, input, 1)) }
    try {
      const [row] = await ctx.db
        .insert(recipe)
        .values({
          id,
          householdId: ctx.householdId,
          createdBy: ctx.userId,
          ...set,
        })
        .onConflictDoUpdate({
          target: recipe.id,
          set,
          setWhere: eq(recipe.householdId, ctx.householdId),
        })
        .returning({ id: recipe.id })
      if (!row) throw new TRPCError({ code: "CONFLICT" })
      return row
    } catch (err) {
      checkError(err, SERVINGS_MESSAGE)
    }
  }),

  // Partial: omitted fields are left as they are. An update with nothing in
  // it is a no-op, not an error, so it can't stall the device's uploads.
  update: householdProcedure.input(updateRecipeSchema).mutation(async ({ ctx, input }) => {
    const { id, ...rest } = input
    const set = {
      ...rest,
      ...(await resolveYield(ctx, input, sql`coalesce(${recipe.servings}, 1)`)),
    }
    const changed = Object.values(set).some((v) => v !== undefined)
    try {
      const [row] = changed
        ? await ctx.db
            .update(recipe)
            .set(set)
            .where(and(eq(recipe.id, id), eq(recipe.householdId, ctx.householdId)))
            .returning({ id: recipe.id })
        : await ctx.db
            .select({ id: recipe.id })
            .from(recipe)
            .where(and(eq(recipe.id, id), eq(recipe.householdId, ctx.householdId)))
      if (!row) throw new TRPCError({ code: "NOT_FOUND" })
      if (set.title !== undefined) await refreshPlannedName(ctx.db, { recipeId: id }, set.title)
      return row
    } catch (err) {
      checkError(err, SERVINGS_MESSAGE)
    }
  }),

  // Soft delete. The ingredients, steps and tag links stay but are hidden.
  // Meal plan entries for it become notes with its title. Deleting a deleted
  // recipe succeeds, so a retried upload doesn't error.
  delete: householdProcedure.input(recipeIdSchema).mutation(async ({ ctx, input }) => {
    await ctx.db.transaction(async (tx) => {
      const [deleted] = await tx
        .update(recipe)
        .set({ deletedAt: new Date() })
        .where(
          and(
            eq(recipe.id, input.id),
            eq(recipe.householdId, ctx.householdId),
            isNull(recipe.deletedAt),
          ),
        )
        .returning({ id: recipe.id })
      if (deleted) await detachPlannedRecipe(tx, deleted.id)
    })
  }),

  ingredients: router({
    create: householdProcedure.input(newRecipeIngredientSchema).mutation(async ({ ctx, input }) => {
      await ownRecipe(ctx.db, ctx.householdId, input.recipeId)
      const { id, recipeId, ...rest } = input
      const set = { ...rest, ...(await resolveIngredient(ctx, input)) }
      try {
        await ctx.db
          .insert(recipeIngredient)
          .values({ id, recipeId, householdId: ctx.householdId, ...set })
          .onConflictDoUpdate({
            target: recipeIngredient.id,
            set,
            setWhere: eq(recipeIngredient.householdId, ctx.householdId),
          })
      } catch (err) {
        checkError(err, "That ingredient's product, name or unit doesn't fit together")
      }
    }),

    update: householdProcedure
      .input(updateRecipeIngredientSchema)
      .mutation(async ({ ctx, input }) => {
        const { id, ...rest } = input
        const [current] = await ctx.db
          .select()
          .from(recipeIngredient)
          .where(
            and(eq(recipeIngredient.id, id), eq(recipeIngredient.householdId, ctx.householdId)),
          )
        if (!current) throw new TRPCError({ code: "NOT_FOUND" })
        const touchesIdentity = ["productId", "name", "unitId", "unitText"].some(
          (key) => rest[key as keyof typeof rest] !== undefined,
        )
        const set = touchesIdentity
          ? { ...rest, ...(await resolveIngredient(ctx, rest, current)) }
          : rest
        if (!Object.values(set).some((v) => v !== undefined)) return
        try {
          await ctx.db
            .update(recipeIngredient)
            .set(set)
            .where(
              and(eq(recipeIngredient.id, id), eq(recipeIngredient.householdId, ctx.householdId)),
            )
        } catch (err) {
          checkError(err, "That ingredient's product, name or unit doesn't fit together")
        }
      }),

    // Hard delete; deleting a gone row succeeds.
    delete: householdProcedure.input(recipeIngredientIdSchema).mutation(async ({ ctx, input }) => {
      await ctx.db
        .delete(recipeIngredient)
        .where(
          and(eq(recipeIngredient.id, input.id), eq(recipeIngredient.householdId, ctx.householdId)),
        )
    }),
  }),

  steps: router({
    create: householdProcedure.input(newRecipeStepSchema).mutation(async ({ ctx, input }) => {
      await ownRecipe(ctx.db, ctx.householdId, input.recipeId)
      const { id, recipeId, ...set } = input
      await ctx.db
        .insert(recipeStep)
        .values({ id, recipeId, householdId: ctx.householdId, ...set })
        .onConflictDoUpdate({
          target: recipeStep.id,
          set,
          setWhere: eq(recipeStep.householdId, ctx.householdId),
        })
    }),

    update: householdProcedure.input(updateRecipeStepSchema).mutation(async ({ ctx, input }) => {
      const { id, ...set } = input
      const where = and(eq(recipeStep.id, id), eq(recipeStep.householdId, ctx.householdId))
      if (!Object.values(set).some((v) => v !== undefined)) {
        const [row] = await ctx.db.select({ id: recipeStep.id }).from(recipeStep).where(where)
        if (!row) throw new TRPCError({ code: "NOT_FOUND" })
        return
      }
      const [row] = await ctx.db
        .update(recipeStep)
        .set(set)
        .where(where)
        .returning({ id: recipeStep.id })
      if (!row) throw new TRPCError({ code: "NOT_FOUND" })
    }),

    delete: householdProcedure.input(recipeStepIdSchema).mutation(async ({ ctx, input }) => {
      await ctx.db
        .delete(recipeStep)
        .where(and(eq(recipeStep.id, input.id), eq(recipeStep.householdId, ctx.householdId)))
    }),
  }),
})

// Called when a product is soft-deleted. Devices never see deleted products,
// so recipes would show a blank: ingredients become plain names (a product's
// own unit becomes text), and a recipe that made it no longer does (falling
// back to 1 serving if it had none). Meal plan entries become notes too.
export async function detachDeletedProduct(
  tx: Tx,
  householdId: string,
  productId: string,
  name: string,
) {
  await tx.execute(sql`
    UPDATE recipe_ingredient i SET
      name = ${name},
      product_id = NULL,
      unit_text = coalesce(
        (SELECT u.name FROM unit u WHERE u.id = i.unit_id AND u.product_id = ${productId}),
        i.unit_text),
      unit_id = CASE
        WHEN EXISTS (SELECT 1 FROM unit u WHERE u.id = i.unit_id AND u.product_id = ${productId})
        THEN NULL ELSE i.unit_id END,
      updated_at = now()
    WHERE i.product_id = ${productId} AND i.household_id = ${householdId}`)
  await tx.execute(sql`
    UPDATE recipe SET
      yields_product_id = NULL, yield_amount = NULL, yield_unit_id = NULL,
      servings = coalesce(servings, 1), updated_at = now()
    WHERE yields_product_id = ${productId} AND household_id = ${householdId}`)
  await detachPlannedProduct(tx, productId, name)
}

// Called before a product's own unit is deleted: ingredients using it keep the
// unit's name as text, and a recipe's yield in it becomes a plain count.
export async function detachDeletedUnit(tx: Tx, householdId: string, unitId: string) {
  await tx.execute(sql`
    UPDATE recipe_ingredient i SET
      unit_text = (SELECT u.name FROM unit u WHERE u.id = i.unit_id),
      unit_id = NULL,
      updated_at = now()
    WHERE i.unit_id = ${unitId} AND i.household_id = ${householdId}`)
  await tx.execute(sql`
    UPDATE recipe SET yield_unit_id = NULL, updated_at = now()
    WHERE yield_unit_id = ${unitId} AND household_id = ${householdId}`)
  await detachPlannedUnit(tx, unitId)
}
