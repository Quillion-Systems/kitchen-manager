import { TRPCError } from "@trpc/server"
import { and, eq, isNull, sql } from "drizzle-orm"
import { product } from "../../db/product"
import { productTag, productTagLink } from "../../db/product-tag"
import {
  mergeProductTagSchema,
  newProductTagLinkSchema,
  newProductTagSchema,
  productTagIdSchema,
  productTagLinkIdSchema,
  renameProductTagSchema,
} from "../../domain"
import type { Context } from "../context"
import { householdProcedure, router } from "../init"

type Db = Context["db"]
type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0]

// Postgres unique_violation, from the (household_id, lower(name)) index.
// Drizzle wraps driver errors, so the code lives on `cause`.
function isUniqueViolation(err: unknown): boolean {
  const { code, cause } = (err ?? {}) as { code?: string; cause?: { code?: string } }
  return (cause?.code ?? code) === "23505"
}

const duplicate = (name: string) =>
  new TRPCError({ code: "CONFLICT", message: `There's already a tag called "${name}"` })

// The live tag a tagging for `tagId` belongs on: itself, or the tag it was
// merged into (following merges of merges). Null if it was deleted.
async function liveTagId(db: Db | Tx, householdId: string, tagId: string): Promise<string | null> {
  let id = tagId
  for (let hop = 0; hop < 20; hop++) {
    const [row] = await db
      .select({ mergedIntoId: productTag.mergedIntoId, deletedAt: productTag.deletedAt })
      .from(productTag)
      .where(and(eq(productTag.id, id), eq(productTag.householdId, householdId)))
    if (!row) return null
    if (!row.deletedAt) return id
    if (!row.mergedIntoId) return null
    id = row.mergedIntoId
  }
  return null
}

// Moves every product from tag `fromId` to tag `intoId` (a product with both
// keeps one), then retires `fromId` as merged.
async function moveAndRetire(tx: Tx, householdId: string, fromId: string, intoId: string) {
  await tx.execute(sql`
    INSERT INTO product_tag_link (household_id, product_id, tag_id)
    SELECT household_id, product_id, ${intoId} FROM product_tag_link WHERE tag_id = ${fromId}
    ON CONFLICT DO NOTHING`)
  await tx.delete(productTagLink).where(eq(productTagLink.tagId, fromId))
  await tx
    .update(productTag)
    .set({ deletedAt: new Date(), mergedIntoId: intoId })
    .where(and(eq(productTag.id, fromId), eq(productTag.householdId, householdId)))
}

// Tags ("Soda", "Cheese") and the links putting them on products.
export const productTagsRouter = router({
  // Idempotent on the client-minted id. If another device already made a tag
  // with this name, the new one is stored as merged into it, so this device's
  // taggings land on the existing tag instead of being lost.
  create: householdProcedure.input(newProductTagSchema).mutation(async ({ ctx, input }) => {
    try {
      await ctx.db
        .insert(productTag)
        .values({ ...input, householdId: ctx.householdId })
        .onConflictDoNothing({ target: productTag.id })
    } catch (err) {
      if (!isUniqueViolation(err)) throw err
      const [existing] = await ctx.db
        .select({ id: productTag.id })
        .from(productTag)
        .where(
          and(
            eq(productTag.householdId, ctx.householdId),
            sql`lower(${productTag.name}) = lower(${input.name})`,
            isNull(productTag.deletedAt),
          ),
        )
      if (!existing) throw err
      await ctx.db
        .insert(productTag)
        .values({
          ...input,
          householdId: ctx.householdId,
          deletedAt: new Date(),
          mergedIntoId: existing.id,
        })
        .onConflictDoNothing({ target: productTag.id })
    }
    const [row] = await ctx.db
      .select({ id: productTag.id, name: productTag.name })
      .from(productTag)
      .where(and(eq(productTag.id, input.id), eq(productTag.householdId, ctx.householdId)))
    if (!row) throw new TRPCError({ code: "CONFLICT" })
    return row
  }),

  rename: householdProcedure.input(renameProductTagSchema).mutation(async ({ ctx, input }) => {
    try {
      const [row] = await ctx.db
        .update(productTag)
        .set({ name: input.name })
        .where(
          and(
            eq(productTag.id, input.id),
            eq(productTag.householdId, ctx.householdId),
            isNull(productTag.deletedAt),
          ),
        )
        .returning({ id: productTag.id, name: productTag.name })
      if (!row) throw new TRPCError({ code: "NOT_FOUND" })
      return row
    } catch (err) {
      if (isUniqueViolation(err)) throw duplicate(input.name)
      throw err
    }
  }),

  // Merge `id` into `intoId`. Retrying after it's done is a no-op.
  merge: householdProcedure.input(mergeProductTagSchema).mutation(async ({ ctx, input }) => {
    if (input.id === input.intoId) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "Can't merge a tag into itself" })
    }
    await ctx.db.transaction(async (tx) => {
      const [from] = await tx
        .select({ deletedAt: productTag.deletedAt })
        .from(productTag)
        .where(and(eq(productTag.id, input.id), eq(productTag.householdId, ctx.householdId)))
      if (!from) throw new TRPCError({ code: "NOT_FOUND" })
      if (from.deletedAt) return
      const intoId = await liveTagId(tx, ctx.householdId, input.intoId)
      if (!intoId || intoId === input.id) {
        throw new TRPCError({ code: "NOT_FOUND", message: "The tag to merge into is gone" })
      }
      await moveAndRetire(tx, ctx.householdId, input.id, intoId)
    })
  }),

  // Soft delete, untagging every product. Deleting a gone tag succeeds, so a
  // retried upload (or the delete that follows a merge) doesn't error.
  delete: householdProcedure.input(productTagIdSchema).mutation(async ({ ctx, input }) => {
    await ctx.db.transaction(async (tx) => {
      const [row] = await tx
        .update(productTag)
        .set({ deletedAt: new Date() })
        .where(
          and(
            eq(productTag.id, input.id),
            eq(productTag.householdId, ctx.householdId),
            isNull(productTag.deletedAt),
          ),
        )
        .returning({ id: productTag.id })
      if (row) await tx.delete(productTagLink).where(eq(productTagLink.tagId, input.id))
    })
  }),

  // Tag a product. A tag that was merged lands on the tag it went into; one
  // that was deleted, or a product that's gone, is skipped rather than
  // refused, so the rest of the device's changes still upload.
  link: householdProcedure.input(newProductTagLinkSchema).mutation(async ({ ctx, input }) => {
    const tagId = await liveTagId(ctx.db, ctx.householdId, input.tagId)
    if (!tagId) return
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
    if (!owned) return
    // Nothing to do if this id or this pair already exists.
    await ctx.db
      .insert(productTagLink)
      .values({ id: input.id, householdId: ctx.householdId, productId: input.productId, tagId })
      .onConflictDoNothing()
  }),

  unlink: householdProcedure.input(productTagLinkIdSchema).mutation(async ({ ctx, input }) => {
    await ctx.db
      .delete(productTagLink)
      .where(and(eq(productTagLink.id, input.id), eq(productTagLink.householdId, ctx.householdId)))
  }),
})
