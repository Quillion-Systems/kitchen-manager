import { TRPCError } from "@trpc/server"
import { and, eq, isNull, or } from "drizzle-orm"
import { inventory } from "../../db/inventory"
import { inventoryEvent } from "../../db/inventory-event"
import { location } from "../../db/location"
import { unit } from "../../db/unit"
import {
  inventoryEventIdSchema,
  newInventoryEventSchema,
  updateInventoryEventSchema,
} from "../../domain"
import type { Context } from "../context"
import { householdProcedure, router } from "../init"

// The item an event belongs to, if it's this household's and not deleted.
async function ownItem(db: Context["db"], householdId: string, inventoryId: string) {
  const [item] = await db
    .select({ id: inventory.id, productId: inventory.productId })
    .from(inventory)
    .where(
      and(
        eq(inventory.id, inventoryId),
        eq(inventory.householdId, householdId),
        isNull(inventory.deletedAt),
      ),
    )
  if (!item) throw new TRPCError({ code: "NOT_FOUND", message: "No such inventory item" })
  return item
}

// An amount can be in any standard unit or one of the item's product's named
// units. (Whether the app can convert it is the client's problem: an amount in
// a unit with no conversion is still saved, and shown as not counted.)
async function checkUnit(db: Context["db"], unitId: string, productId: string) {
  const [found] = await db
    .select({ id: unit.id })
    .from(unit)
    .where(and(eq(unit.id, unitId), or(isNull(unit.productId), eq(unit.productId, productId))))
  if (!found) throw new TRPCError({ code: "BAD_REQUEST", message: "Unknown unit for this product" })
}

// Like inventory's ownLocation: a location deleted on another device becomes
// "no location" rather than failing the upload.
async function ownLocation(db: Context["db"], householdId: string, locationId: string | null) {
  if (!locationId) return null
  const [owned] = await db
    .select({ id: location.id })
    .from(location)
    .where(and(eq(location.id, locationId), eq(location.householdId, householdId)))
  return owned ? locationId : null
}

const toEvent = (row: typeof inventoryEvent.$inferSelect) => ({
  id: row.id,
  inventoryId: row.inventoryId,
  kind: row.kind,
  qty: row.qty === null ? null : Number(row.qty),
  unitId: row.unitId,
  reason: row.reason,
  locationId: row.locationId,
  occurredAt: row.occurredAt.toISOString(),
  userId: row.userId,
})

// The history of an inventory item. Every write is scoped to ctx.householdId.
export const inventoryEventsRouter = router({
  // Idempotent on the client-minted id: a retried upload returns the row
  // already saved rather than logging the same use twice.
  create: householdProcedure.input(newInventoryEventSchema).mutation(async ({ ctx, input }) => {
    const item = await ownItem(ctx.db, ctx.householdId, input.inventoryId)
    if (input.unitId) await checkUnit(ctx.db, input.unitId, item.productId)
    const [inserted] = await ctx.db
      .insert(inventoryEvent)
      .values({
        id: input.id,
        householdId: ctx.householdId,
        inventoryId: item.id,
        kind: input.kind,
        qty: input.qty == null ? null : String(input.qty),
        unitId: input.unitId ?? null,
        reason: input.reason ?? null,
        locationId: await ownLocation(ctx.db, ctx.householdId, input.locationId ?? null),
        occurredAt: input.occurredAt ? new Date(input.occurredAt) : undefined,
        userId: ctx.userId,
      })
      .onConflictDoNothing({ target: inventoryEvent.id })
      .returning()
    if (inserted) return toEvent(inserted)
    const [existing] = await ctx.db
      .select()
      .from(inventoryEvent)
      .where(and(eq(inventoryEvent.id, input.id), eq(inventoryEvent.householdId, ctx.householdId)))
    if (!existing) throw new TRPCError({ code: "CONFLICT" })
    return toEvent(existing)
  }),

  // Fix a logged amount, unit, reason, or date. Only used, wasted, and
  // adjusted entries have those.
  update: householdProcedure.input(updateInventoryEventSchema).mutation(async ({ ctx, input }) => {
    const where = and(
      eq(inventoryEvent.id, input.id),
      eq(inventoryEvent.householdId, ctx.householdId),
      isNull(inventoryEvent.deletedAt),
    )
    const [current] = await ctx.db.select().from(inventoryEvent).where(where)
    if (!current) throw new TRPCError({ code: "NOT_FOUND" })
    if (current.kind === "moved" || current.kind === "opened") {
      throw new TRPCError({ code: "BAD_REQUEST", message: `A ${current.kind} entry has no amount` })
    }
    if (input.qty !== undefined) {
      const ok = current.kind === "adjusted" ? input.qty !== 0 : input.qty > 0
      if (!ok) throw new TRPCError({ code: "BAD_REQUEST", message: "Invalid amount" })
    }
    if (input.reason && current.kind !== "wasted") {
      throw new TRPCError({ code: "BAD_REQUEST", message: "Only wasted entries have a reason" })
    }
    if (input.unitId) {
      const item = await ownItem(ctx.db, ctx.householdId, current.inventoryId)
      await checkUnit(ctx.db, input.unitId, item.productId)
    }
    const [row] = await ctx.db
      .update(inventoryEvent)
      .set({
        qty: input.qty === undefined ? undefined : String(input.qty),
        unitId: input.unitId,
        reason: input.reason,
        occurredAt: input.occurredAt === undefined ? undefined : new Date(input.occurredAt),
      })
      .where(where)
      .returning()
    if (!row) throw new TRPCError({ code: "NOT_FOUND" })
    return toEvent(row)
  }),

  // Remove a mistaken entry. Soft delete, so the removal syncs to every device.
  // Removing one that's already gone (or whose item was deleted) succeeds, so a
  // retried upload doesn't error.
  softDelete: householdProcedure.input(inventoryEventIdSchema).mutation(async ({ ctx, input }) => {
    await ctx.db
      .update(inventoryEvent)
      .set({ deletedAt: new Date() })
      .where(
        and(
          eq(inventoryEvent.id, input.id),
          eq(inventoryEvent.householdId, ctx.householdId),
          isNull(inventoryEvent.deletedAt),
        ),
      )
  }),
})
