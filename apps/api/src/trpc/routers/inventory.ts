import { TRPCError } from "@trpc/server"
import { and, asc, eq, isNull } from "drizzle-orm"
import { inventory } from "../../db/inventory"
import { inventoryEvent } from "../../db/inventory-event"
import { location } from "../../db/location"
import {
  type Inventory,
  inventoryIdSchema,
  newInventorySchema,
  updateInventorySchema,
} from "../../domain"
import type { Context } from "../context"
import { householdProcedure, router } from "../init"

// Map a DB row to the wire/domain Inventory: drop the DB-only `householdId`,
// coerce the numeric `qty` from the Postgres-precise string Drizzle hands us
// to a JS number, convert timestamptz Dates to ISO strings so the shape
// matches @kitchen-manager/validation's inventorySchema.
function toInventory(row: typeof inventory.$inferSelect): Inventory {
  return {
    id: row.id,
    productId: row.productId,
    qty: Number(row.qty),
    unitId: row.unitId,
    locationId: row.locationId,
    expiresAt: row.expiresAt ? row.expiresAt.toISOString() : null,
    purchasedAt: row.purchasedAt.toISOString(),
    openedAt: row.openedAt ? row.openedAt.toISOString() : null,
    price: row.price === null ? null : Number(row.price),
    notes: row.notes,
    addedByUserId: row.addedByUserId,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    deletedAt: row.deletedAt ? row.deletedAt.toISOString() : null,
  }
}

const toDate = (iso: string | null | undefined) =>
  iso === undefined ? undefined : iso === null ? null : new Date(iso)
const toPrice = (price: number | null | undefined) =>
  price === undefined ? undefined : price === null ? null : price.toFixed(2)

// A location id from the client must name one of this household's locations.
// An unknown one becomes null (no location) rather than an error: another
// device may have deleted the location while this one was offline, and
// rejecting the upload would drop the whole item.
async function ownLocation(
  db: Context["db"],
  householdId: string,
  locationId: string | null | undefined,
) {
  if (!locationId) return locationId
  const [owned] = await db
    .select({ id: location.id })
    .from(location)
    .where(and(eq(location.id, locationId), eq(location.householdId, householdId)))
  return owned ? locationId : null
}

// Every query is scoped to ctx.householdId, so ownership is enforced in the
// WHERE clause and never trusted from input. Reads exclude tombstones — the
// row stays in the table for sync but never surfaces. Sort is `expiresAt asc`
// (Postgres default puts NULL last for ASC) so items closest to expiring are
// at the top of the list and items with no expiry sit at the bottom.
export const inventoryRouter = router({
  list: householdProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db
      .select()
      .from(inventory)
      .where(and(eq(inventory.householdId, ctx.householdId), isNull(inventory.deletedAt)))
      .orderBy(asc(inventory.expiresAt), asc(inventory.createdAt))
    return rows.map(toInventory)
  }),

  // The client may mint the id (PowerSync offline creates); fall back to the
  // DB default when absent. Retried uploads (same id, PowerSync recovering a
  // lost ack) upsert — setWhere scopes the conflict update to the owner so a
  // guessed id can never overwrite another household's row. `addedByUserId`
  // is set once from the acting user on insert; retries don't re-stamp it so
  // attribution stays stable.
  create: householdProcedure.input(newInventorySchema).mutation(async ({ ctx, input }) => {
    const locationId = await ownLocation(ctx.db, ctx.householdId, input.locationId)
    const set = {
      productId: input.productId,
      // numeric columns in Drizzle round-trip as strings to preserve precision
      qty: String(input.qty),
      unitId: input.unitId,
      locationId: locationId ?? null,
      expiresAt: toDate(input.expiresAt) ?? null,
      // Omitted means "now", via the column default.
      purchasedAt: toDate(input.purchasedAt) ?? undefined,
      openedAt: toDate(input.openedAt) ?? null,
      price: toPrice(input.price) ?? null,
      notes: input.notes ?? null,
    }
    const values = { householdId: ctx.householdId, addedByUserId: ctx.userId, ...set }
    const [row] = input.id
      ? await ctx.db
          .insert(inventory)
          .values({ id: input.id, ...values })
          .onConflictDoUpdate({
            target: inventory.id,
            set,
            setWhere: eq(inventory.householdId, ctx.householdId),
          })
          .returning()
      : await ctx.db.insert(inventory).values(values).returning()
    if (!row) throw new TRPCError({ code: "CONFLICT" })
    return toInventory(row)
  }),

  // Partial update: `id` names the row; any mutable field in the input may be
  // set, and an omitted field is left unchanged. `productId` is intentionally
  // immutable at the API — swap by delete + recreate. Nullable fields can be
  // set to null to clear them.
  update: householdProcedure.input(updateInventorySchema).mutation(async ({ ctx, input }) => {
    const { id, qty, unitId, expiresAt, purchasedAt, openedAt, price, notes } = input
    const locationId = await ownLocation(ctx.db, ctx.householdId, input.locationId)
    // Undefined fields are skipped by Drizzle, so they stay unchanged.
    const values: Partial<typeof inventory.$inferInsert> = {
      qty: qty === undefined ? undefined : String(qty),
      unitId,
      locationId,
      expiresAt: toDate(expiresAt),
      purchasedAt: purchasedAt === undefined ? undefined : new Date(purchasedAt),
      openedAt: toDate(openedAt),
      price: toPrice(price),
      notes,
    }

    const [row] = await ctx.db
      .update(inventory)
      .set(values)
      .where(
        and(
          eq(inventory.id, id),
          eq(inventory.householdId, ctx.householdId),
          isNull(inventory.deletedAt),
        ),
      )
      .returning()
    if (!row) throw new TRPCError({ code: "NOT_FOUND" })
    return toInventory(row)
  }),

  // Soft delete, for an item added by mistake: stamp deletedAt on the item and
  // its history, so both drop out of the sync rules. (An item that's been used
  // up isn't deleted; it just has nothing left.)
  softDelete: householdProcedure.input(inventoryIdSchema).mutation(async ({ ctx, input }) => {
    return ctx.db.transaction(async (tx) => {
      const deletedAt = new Date()
      const [row] = await tx
        .update(inventory)
        .set({ deletedAt })
        .where(
          and(
            eq(inventory.id, input.id),
            eq(inventory.householdId, ctx.householdId),
            isNull(inventory.deletedAt),
          ),
        )
        .returning()
      if (!row) throw new TRPCError({ code: "NOT_FOUND" })
      await tx
        .update(inventoryEvent)
        .set({ deletedAt })
        .where(and(eq(inventoryEvent.inventoryId, row.id), isNull(inventoryEvent.deletedAt)))
      return toInventory(row)
    })
  }),
})
