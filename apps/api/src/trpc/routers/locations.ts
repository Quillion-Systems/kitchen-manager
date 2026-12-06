import { TRPCError } from "@trpc/server"
import { and, eq } from "drizzle-orm"
import { location } from "../../db/location"
import { locationIdSchema, newLocationSchema, updateLocationSchema } from "../../domain"
import { householdProcedure, router } from "../init"

// Postgres unique_violation, from the (household_id, lower(name)) index.
// Drizzle wraps driver errors, so the code lives on `cause`.
function isUniqueViolation(err: unknown): boolean {
  const { code, cause } = (err ?? {}) as { code?: string; cause?: { code?: string } }
  return (cause?.code ?? code) === "23505"
}

const duplicate = (name: string) =>
  new TRPCError({ code: "CONFLICT", message: `There's already a location called "${name}"` })

export const locationsRouter = router({
  // Idempotent on the client-minted id, so a retried upload succeeds. Another
  // location with the same name is a CONFLICT.
  create: householdProcedure.input(newLocationSchema).mutation(async ({ ctx, input }) => {
    try {
      await ctx.db
        .insert(location)
        .values({ ...input, householdId: ctx.householdId })
        .onConflictDoNothing({ target: location.id })
    } catch (err) {
      if (isUniqueViolation(err)) throw duplicate(input.name)
      throw err
    }
    const [row] = await ctx.db
      .select({ id: location.id, name: location.name })
      .from(location)
      .where(and(eq(location.id, input.id), eq(location.householdId, ctx.householdId)))
    if (!row) throw new TRPCError({ code: "CONFLICT" })
    return row
  }),

  rename: householdProcedure.input(updateLocationSchema).mutation(async ({ ctx, input }) => {
    try {
      const [row] = await ctx.db
        .update(location)
        .set({ name: input.name })
        .where(and(eq(location.id, input.id), eq(location.householdId, ctx.householdId)))
        .returning({ id: location.id, name: location.name })
      if (!row) throw new TRPCError({ code: "NOT_FOUND" })
      return row
    } catch (err) {
      if (isUniqueViolation(err)) throw duplicate(input.name)
      throw err
    }
  }),

  // Hard delete; the FK sets the location of its inventory items to null.
  // Deleting a missing row succeeds, so a retried upload doesn't error.
  delete: householdProcedure.input(locationIdSchema).mutation(async ({ ctx, input }) => {
    await ctx.db
      .delete(location)
      .where(and(eq(location.id, input.id), eq(location.householdId, ctx.householdId)))
  }),
})
