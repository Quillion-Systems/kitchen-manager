import { TRPCError } from "@trpc/server"
import { and, eq, inArray, isNull } from "drizzle-orm"
import { product } from "../../db/product"
import { productConversion } from "../../db/product-conversion"
import { unit } from "../../db/unit"
import { newProductConversionSchema, productConversionIdSchema } from "../../domain"
import { householdProcedure, router } from "../init"

export const productConversionsRouter = router({
  // Idempotent on the client-minted id, like brands.create. A second row for the
  // same product, from and to units is a CONFLICT (the client replaces instead).
  create: householdProcedure.input(newProductConversionSchema).mutation(async ({ ctx, input }) => {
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

    // Each unit is a standard unit or a named unit of this product. Two
    // standard units of one category already convert, so a row for them would
    // only be able to disagree with the factors.
    const units = await ctx.db
      .select({ id: unit.id, category: unit.category, productId: unit.productId })
      .from(unit)
      .where(inArray(unit.id, [input.fromUnitId, input.toUnitId]))
    const usable = units.filter((u) => u.productId === null || u.productId === input.productId)
    if (input.fromUnitId === input.toUnitId || usable.length !== 2) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "Unknown unit for this product" })
    }
    const [a, b] = usable
    if (a && b && a.category === b.category && a.category !== "product") {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "These units already convert; a conversion needs different kinds of unit",
      })
    }

    await ctx.db
      .insert(productConversion)
      .values({ ...input, householdId: ctx.householdId })
      .onConflictDoNothing()
    const [row] = await ctx.db
      .select({ id: productConversion.id })
      .from(productConversion)
      .where(
        and(eq(productConversion.id, input.id), eq(productConversion.householdId, ctx.householdId)),
      )
    if (!row) throw new TRPCError({ code: "CONFLICT" })
    return row
  }),

  // Deleting a missing row succeeds. The client replaces a conversion as delete +
  // create in one transaction, so a NOT_FOUND on retry would discard the create.
  delete: householdProcedure.input(productConversionIdSchema).mutation(async ({ ctx, input }) => {
    await ctx.db
      .delete(productConversion)
      .where(
        and(eq(productConversion.id, input.id), eq(productConversion.householdId, ctx.householdId)),
      )
  }),
})
