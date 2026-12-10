import { TRPCError } from "@trpc/server"
import { and, eq, isNull } from "drizzle-orm"
import { inventory } from "../../db/inventory"
import { inventoryEvent } from "../../db/inventory-event"
import { product } from "../../db/product"
import { unit } from "../../db/unit"
import { newProductUnitSchema, renameProductUnitSchema, unitIdSchema } from "../../domain"
import { householdProcedure, router } from "../init"
import { detachDeletedUnit } from "./recipes"

// Postgres unique_violation (name unique per product, case-insensitive) and
// foreign_key_violation (a named unit still used by inventory). Drizzle wraps
// driver errors, so the code lives on `cause`.
function pgCode(err: unknown) {
  const { code, cause } = (err ?? {}) as { code?: string; cause?: { code?: string } }
  return cause?.code ?? code
}

const duplicate = (name: string) =>
  new TRPCError({ code: "CONFLICT", message: `This product already has a unit called "${name}"` })

// Named units for one product ("bottle", "big bag"), stored in the unit table
// with category "product". What they hold comes from product conversions.
export const productUnitsRouter = router({
  // Idempotent on the client-minted id, so a retried upload succeeds.
  create: householdProcedure.input(newProductUnitSchema).mutation(async ({ ctx, input }) => {
    const [owned] = await ctx.db
      .select({ id: product.id })
      .from(product)
      .where(
        and(
          eq(product.id, input.productId),
          eq(product.householdId, ctx.householdId),
          isNull(product.deletedAt),
        ),
      )
    if (!owned) throw new TRPCError({ code: "NOT_FOUND" })
    try {
      await ctx.db
        .insert(unit)
        .values({
          id: input.id,
          name: input.name,
          abbreviation: input.name,
          category: "product",
          toBaseFactor: "1",
          householdId: ctx.householdId,
          productId: input.productId,
        })
        .onConflictDoNothing({ target: unit.id })
    } catch (err) {
      if (pgCode(err) === "23505") throw duplicate(input.name)
      throw err
    }
    const [row] = await ctx.db
      .select({ id: unit.id, name: unit.name })
      .from(unit)
      .where(and(eq(unit.id, input.id), eq(unit.householdId, ctx.householdId)))
    if (!row) throw new TRPCError({ code: "CONFLICT" })
    return row
  }),

  rename: householdProcedure.input(renameProductUnitSchema).mutation(async ({ ctx, input }) => {
    try {
      const [row] = await ctx.db
        .update(unit)
        .set({ name: input.name, abbreviation: input.name })
        .where(and(eq(unit.id, input.id), eq(unit.householdId, ctx.householdId)))
        .returning({ id: unit.id, name: unit.name })
      if (!row) throw new TRPCError({ code: "NOT_FOUND" })
      return row
    } catch (err) {
      if (pgCode(err) === "23505") throw duplicate(input.name)
      throw err
    }
  }),

  // Deletes the unit and its conversions. Refused while inventory, its
  // history (soft-deleted rows included), or nutrition facts still use it;
  // recipes don't block it. Deleting a
  // missing row succeeds, so a retried upload doesn't error.
  delete: householdProcedure.input(unitIdSchema).mutation(async ({ ctx, input }) => {
    const [inUse] = await ctx.db
      .select({ id: inventory.id })
      .from(inventory)
      .where(and(eq(inventory.unitId, input.id), eq(inventory.householdId, ctx.householdId)))
      .limit(1)
    const [inHistory] = await ctx.db
      .select({ id: inventoryEvent.id })
      .from(inventoryEvent)
      .where(
        and(eq(inventoryEvent.unitId, input.id), eq(inventoryEvent.householdId, ctx.householdId)),
      )
      .limit(1)
    if (inUse || inHistory) {
      throw new TRPCError({ code: "CONFLICT", message: "Inventory still uses this unit" })
    }
    const [inNutrition] = await ctx.db
      .select({ id: product.id })
      .from(product)
      .where(and(eq(product.nutritionUnitId, input.id), eq(product.householdId, ctx.householdId)))
      .limit(1)
    if (inNutrition) {
      throw new TRPCError({ code: "CONFLICT", message: "Nutrition facts are per this unit" })
    }
    // Recipes keep the unit's name as text.
    await ctx.db.transaction(async (tx) => {
      await detachDeletedUnit(tx, ctx.householdId, input.id)
      await tx.delete(unit).where(and(eq(unit.id, input.id), eq(unit.householdId, ctx.householdId)))
    })
  }),
})
