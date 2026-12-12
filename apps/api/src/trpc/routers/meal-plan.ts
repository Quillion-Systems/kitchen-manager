import { TRPCError } from "@trpc/server"
import { and, eq, sql } from "drizzle-orm"
import { mealPlanEntry, mealSlot } from "../../db/meal-plan"
import { product } from "../../db/product"
import { recipe } from "../../db/recipe"
import { unit } from "../../db/unit"
import {
  mealPlanEntryIdSchema,
  mealSlotIdSchema,
  newMealPlanEntrySchema,
  newMealSlotSchema,
  updateMealPlanEntrySchema,
  updateMealSlotSchema,
} from "../../domain"
import type { Context } from "../context"
import { householdProcedure, router } from "../init"

type Db = Context["db"]
type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0]
type Ctx = { db: Db; householdId: string; userId: string }

// Meal slots and meal plan entries, uploaded row by row from devices. Every
// write is idempotent on the client-minted id, so a retried upload succeeds.
// An error drops the device's whole save (see the connector), so races with
// other devices (a recipe, product, unit or slot deleted meanwhile) are
// absorbed, not refused.

function pgCode(err: unknown) {
  const { code, cause } = (err ?? {}) as { code?: string; cause?: { code?: string } }
  return cause?.code ?? code
}

const bad = (message: string) => new TRPCError({ code: "BAD_REQUEST", message })

function slotNameTaken(err: unknown, name: string | undefined): never {
  if (pgCode(err) === "23505") {
    throw new TRPCError({
      code: "CONFLICT",
      message: `There's already a meal called "${name ?? ""}"`,
    })
  }
  throw err
}

function unitError(err: unknown): never {
  if (pgCode(err) === "23514") throw bad("A product's own unit can only be used with that product")
  throw err
}

export const mealSlotsRouter = router({
  create: householdProcedure.input(newMealSlotSchema).mutation(async ({ ctx, input }) => {
    const { id, ...set } = input
    try {
      const [row] = await ctx.db
        .insert(mealSlot)
        .values({ id, householdId: ctx.householdId, ...set })
        .onConflictDoUpdate({
          target: mealSlot.id,
          set,
          setWhere: eq(mealSlot.householdId, ctx.householdId),
        })
        .returning({ id: mealSlot.id })
      if (!row) throw new TRPCError({ code: "CONFLICT" })
    } catch (err) {
      slotNameTaken(err, input.name)
    }
  }),

  // Rename and/or reorder. A rename refreshes the saved slot name on entries,
  // so personal entries still find it by name after a household switch.
  update: householdProcedure.input(updateMealSlotSchema).mutation(async ({ ctx, input }) => {
    const { id, ...set } = input
    const where = and(eq(mealSlot.id, id), eq(mealSlot.householdId, ctx.householdId))
    try {
      await ctx.db.transaction(async (tx) => {
        const [row] = Object.values(set).some((v) => v !== undefined)
          ? await tx.update(mealSlot).set(set).where(where).returning({ id: mealSlot.id })
          : await tx.select({ id: mealSlot.id }).from(mealSlot).where(where)
        if (!row) throw new TRPCError({ code: "NOT_FOUND" })
        if (set.name !== undefined) {
          await tx
            .update(mealPlanEntry)
            .set({ slotName: set.name })
            .where(eq(mealPlanEntry.slotId, id))
        }
      })
    } catch (err) {
      slotNameTaken(err, input.name)
    }
  }),

  // Hard delete. Its entries fall into "Other": the foreign key clears their
  // slot, and household entries lose the saved name too, so they stay in
  // Other even if a slot with that name comes back. Personal entries keep it,
  // like any personal entry whose slot isn't in the current household.
  delete: householdProcedure.input(mealSlotIdSchema).mutation(async ({ ctx, input }) => {
    await ctx.db.transaction(async (tx) => {
      await tx
        .update(mealPlanEntry)
        .set({ slotName: null })
        .where(
          and(eq(mealPlanEntry.slotId, input.id), eq(mealPlanEntry.householdId, ctx.householdId)),
        )
      await tx
        .delete(mealSlot)
        .where(and(eq(mealSlot.id, input.id), eq(mealSlot.householdId, ctx.householdId)))
    })
  }),
})

type EntryInput = {
  slotId?: string | null
  slotName?: string | null
  recipeId?: string | null
  productId?: string | null
  name?: string
  unitId?: string | null
  unitName?: string | null
}

// Checks what an entry links to, against the signed-in person's household
// (`current` fills in what a partial update leaves out). A recipe or product
// deleted meanwhile turns the entry into a note, keeping its name; a slot or
// unit deleted meanwhile is dropped (the slot to "Other", the unit to its
// saved label). The saved names are refreshed from what's linked.
async function resolveEntry(ctx: Ctx, input: EntryInput, current?: EntryInput) {
  const pick = <K extends keyof EntryInput>(key: K) =>
    input[key] !== undefined ? input[key] : (current?.[key] ?? null)
  let slotId = pick("slotId")
  let slotName = pick("slotName")
  let recipeId = pick("recipeId")
  let productId = pick("productId")
  let name = pick("name") ?? ""
  let unitId = pick("unitId")
  let unitName = pick("unitName")
  let productGone = false

  if (recipeId && productId) throw bad("An entry is a recipe or a product, not both")

  if (slotId && input.slotId !== undefined) {
    const [slot] = await ctx.db
      .select({ name: mealSlot.name })
      .from(mealSlot)
      .where(and(eq(mealSlot.id, slotId), eq(mealSlot.householdId, ctx.householdId)))
    if (slot) slotName = slot.name
    else slotId = null
  }

  if (recipeId && input.recipeId !== undefined) {
    const [found] = await ctx.db
      .select({ title: recipe.title, deletedAt: recipe.deletedAt })
      .from(recipe)
      .where(and(eq(recipe.id, recipeId), eq(recipe.householdId, ctx.householdId)))
    if (!found) throw bad("Unknown recipe")
    name = found.title
    if (found.deletedAt) recipeId = null
  }

  if (productId && input.productId !== undefined) {
    const [found] = await ctx.db
      .select({ name: product.name, deletedAt: product.deletedAt })
      .from(product)
      .where(and(eq(product.id, productId), eq(product.householdId, ctx.householdId)))
    if (!found) throw bad("Unknown product")
    name = found.name
    if (found.deletedAt) {
      productId = null
      productGone = true
    }
  }

  if (unitId && (input.unitId !== undefined || input.productId !== undefined)) {
    const [u] = await ctx.db
      .select({
        name: unit.name,
        abbreviation: unit.abbreviation,
        productId: unit.productId,
        householdId: unit.householdId,
      })
      .from(unit)
      .where(eq(unit.id, unitId))
    if (!u || (u.productId !== null && u.householdId !== ctx.householdId)) {
      unitId = null
    } else if (u.productId !== null && u.productId !== productId) {
      // Its product was deleted meanwhile: keep the unit as a label.
      if (productGone) {
        unitName = u.name
        unitId = null
      } else {
        throw bad("A product's own unit can only be used with that product")
      }
    } else {
      unitName = u.abbreviation ?? u.name
    }
  }

  return { slotId, slotName, recipeId, productId, name, unitId, unitName }
}

// The signed-in person's entry: on their household's plan, or their own.
function ownEntry(ctx: Ctx) {
  return sql`(${mealPlanEntry.householdId} = ${ctx.householdId} OR ${mealPlanEntry.ownerId} = ${ctx.userId})`
}

export const mealPlanRouter = router({
  create: householdProcedure.input(newMealPlanEntrySchema).mutation(async ({ ctx, input }) => {
    const { id, personal, ...rest } = input
    const set = { ...rest, ...(await resolveEntry(ctx, rest)) }
    const owner = personal
      ? { ownerId: ctx.userId, householdId: null }
      : { householdId: ctx.householdId, ownerId: null, addedBy: ctx.userId }
    try {
      const [row] = await ctx.db
        .insert(mealPlanEntry)
        .values({ id, ...owner, ...set })
        .onConflictDoUpdate({ target: mealPlanEntry.id, set, setWhere: ownEntry(ctx) })
        .returning({ id: mealPlanEntry.id })
      if (!row) throw new TRPCError({ code: "CONFLICT" })
    } catch (err) {
      unitError(err)
    }
  }),

  // Partial: omitted fields are left as they are. Links are only re-checked
  // when they change, so a personal entry whose recipe is in a household its
  // owner has left can still be moved or renamed.
  update: householdProcedure.input(updateMealPlanEntrySchema).mutation(async ({ ctx, input }) => {
    const { id, ...rest } = input
    const where = and(eq(mealPlanEntry.id, id), ownEntry(ctx))
    const [current] = await ctx.db.select().from(mealPlanEntry).where(where)
    if (!current) throw new TRPCError({ code: "NOT_FOUND" })
    const touchesLinks = ["slotId", "recipeId", "productId", "unitId"].some(
      (key) => rest[key as keyof typeof rest] !== undefined,
    )
    const set = touchesLinks ? { ...rest, ...(await resolveEntry(ctx, rest, current)) } : rest
    if (!Object.values(set).some((v) => v !== undefined)) return
    try {
      await ctx.db.update(mealPlanEntry).set(set).where(where)
    } catch (err) {
      unitError(err)
    }
  }),

  // Hard delete; deleting a gone entry succeeds.
  delete: householdProcedure.input(mealPlanEntryIdSchema).mutation(async ({ ctx, input }) => {
    await ctx.db.delete(mealPlanEntry).where(and(eq(mealPlanEntry.id, input.id), ownEntry(ctx)))
  }),
})

// Called when a recipe is soft-deleted: entries planning it become notes with
// its title, on every plan (personal plans included).
export async function detachPlannedRecipe(tx: Tx | Db, recipeId: string) {
  await tx.execute(sql`
    UPDATE meal_plan_entry e SET name = r.title, recipe_id = NULL, updated_at = now()
    FROM recipe r
    WHERE e.recipe_id = ${recipeId} AND r.id = e.recipe_id`)
}

// Called when a product is soft-deleted: entries become notes with its name,
// and a unit of the product's own becomes a plain label.
export async function detachPlannedProduct(tx: Tx, productId: string, name: string) {
  await tx.execute(sql`
    UPDATE meal_plan_entry e SET
      name = ${name},
      product_id = NULL,
      unit_name = coalesce(
        (SELECT u.name FROM unit u WHERE u.id = e.unit_id AND u.product_id = ${productId}),
        e.unit_name),
      unit_id = CASE
        WHEN EXISTS (SELECT 1 FROM unit u WHERE u.id = e.unit_id AND u.product_id = ${productId})
        THEN NULL ELSE e.unit_id END,
      updated_at = now()
    WHERE e.product_id = ${productId}`)
}

// Called before a product's own unit is deleted: entries keep its name.
export async function detachPlannedUnit(tx: Tx, unitId: string) {
  await tx.execute(sql`
    UPDATE meal_plan_entry e SET
      unit_name = (SELECT u.name FROM unit u WHERE u.id = e.unit_id),
      unit_id = NULL,
      updated_at = now()
    WHERE e.unit_id = ${unitId}`)
}

// Called when a recipe or product is renamed, so the saved copy stays current
// for when it's out of reach.
export async function refreshPlannedName(
  tx: Tx | Db,
  link: { recipeId: string } | { productId: string },
  name: string,
) {
  await tx
    .update(mealPlanEntry)
    .set({ name })
    .where(
      "recipeId" in link
        ? eq(mealPlanEntry.recipeId, link.recipeId)
        : eq(mealPlanEntry.productId, link.productId),
    )
}
