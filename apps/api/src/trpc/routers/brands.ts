import { TRPCError } from "@trpc/server"
import { and, eq } from "drizzle-orm"
import { brand } from "../../db/brand"
import { newBrandSchema } from "../../domain"
import { householdProcedure, router } from "../init"

export const brandsRouter = router({
  // Idempotent on the client-minted id, so a retried upload succeeds. Another
  // brand with the same name is a CONFLICT.
  create: householdProcedure.input(newBrandSchema).mutation(async ({ ctx, input }) => {
    await ctx.db
      .insert(brand)
      .values({ ...input, householdId: ctx.householdId })
      .onConflictDoNothing()
    const [row] = await ctx.db
      .select({ id: brand.id, name: brand.name })
      .from(brand)
      .where(and(eq(brand.id, input.id), eq(brand.householdId, ctx.householdId)))
    if (!row) throw new TRPCError({ code: "CONFLICT" })
    return row
  }),
})
