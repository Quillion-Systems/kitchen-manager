import { TRPCError } from "@trpc/server"
import { type SQL, sql } from "drizzle-orm"
import type { z } from "zod"
import {
  mergeProductTagSchema,
  newProductTagSchema,
  productTagIdSchema,
  productTagLinkIdSchema,
  renameProductTagSchema,
} from "../../domain"
import type { Context } from "../context"
import { householdProcedure, router } from "../init"

type Db = Context["db"]
type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0]

// Tags ("Soda", "Dinner") and the links putting them on items, for products and
// recipes alike. The tables have the same shape (see product-tag.ts and
// recipe.ts), so one router serves both; only the table names differ.
export type TagTables = {
  // e.g. "product_tag"
  tag: string
  // e.g. "product_tag_link"
  link: string
  // The tagged table and its column in the link table: "product", "product_id".
  item: string
  itemColumn: string
}

// Postgres unique_violation, from the (household_id, lower(name)) index.
// Drizzle wraps driver errors, so the code lives on `cause`.
function isUniqueViolation(err: unknown): boolean {
  const { code, cause } = (err ?? {}) as { code?: string; cause?: { code?: string } }
  return (cause?.code ?? code) === "23505"
}

const duplicate = (name: string) =>
  new TRPCError({ code: "CONFLICT", message: `There's already a tag called "${name}"` })

async function rows<T>(db: Db | Tx, query: SQL): Promise<T[]> {
  return [...(await db.execute(query))] as T[]
}

type LinkInput = { id: string; tagId: string }

export function tagsRouter<L extends z.ZodType<LinkInput>>(
  tables: TagTables,
  linkSchema: L,
  itemIdOf: (input: z.infer<L>) => string,
) {
  const tag = sql.identifier(tables.tag)
  const link = sql.identifier(tables.link)
  const item = sql.identifier(tables.item)
  const itemColumn = sql.identifier(tables.itemColumn)

  // The live tag a tagging for `tagId` belongs on: itself, or the tag it was
  // merged into (following merges of merges). Null if it was deleted.
  async function liveTagId(db: Db | Tx, householdId: string, tagId: string) {
    let id = tagId
    for (let hop = 0; hop < 20; hop++) {
      const [row] = await rows<{ merged_into_id: string | null; deleted_at: unknown }>(
        db,
        sql`SELECT merged_into_id, deleted_at FROM ${tag}
            WHERE id = ${id} AND household_id = ${householdId}`,
      )
      if (!row) return null
      if (!row.deleted_at) return id
      if (!row.merged_into_id) return null
      id = row.merged_into_id
    }
    return null
  }

  const tagRow = async (db: Db | Tx, householdId: string, id: string) =>
    (
      await rows<{ id: string; name: string }>(
        db,
        sql`SELECT id, name FROM ${tag} WHERE id = ${id} AND household_id = ${householdId}`,
      )
    )[0]

  return router({
    // Idempotent on the client-minted id. If another device already made a tag
    // with this name, the new one is stored as merged into it, so this device's
    // taggings land on the existing tag instead of being lost.
    create: householdProcedure.input(newProductTagSchema).mutation(async ({ ctx, input }) => {
      try {
        await ctx.db.execute(sql`
          INSERT INTO ${tag} (id, household_id, name)
          VALUES (${input.id}, ${ctx.householdId}, ${input.name})
          ON CONFLICT (id) DO NOTHING`)
      } catch (err) {
        if (!isUniqueViolation(err)) throw err
        const [existing] = await rows<{ id: string }>(
          ctx.db,
          sql`SELECT id FROM ${tag}
              WHERE household_id = ${ctx.householdId} AND lower(name) = lower(${input.name})
                AND deleted_at IS NULL`,
        )
        if (!existing) throw err
        await ctx.db.execute(sql`
          INSERT INTO ${tag} (id, household_id, name, deleted_at, merged_into_id)
          VALUES (${input.id}, ${ctx.householdId}, ${input.name}, now(), ${existing.id})
          ON CONFLICT (id) DO NOTHING`)
      }
      const row = await tagRow(ctx.db, ctx.householdId, input.id)
      if (!row) throw new TRPCError({ code: "CONFLICT" })
      return row
    }),

    rename: householdProcedure.input(renameProductTagSchema).mutation(async ({ ctx, input }) => {
      try {
        const [row] = await rows<{ id: string; name: string }>(
          ctx.db,
          sql`UPDATE ${tag} SET name = ${input.name}, updated_at = now()
              WHERE id = ${input.id} AND household_id = ${ctx.householdId} AND deleted_at IS NULL
              RETURNING id, name`,
        )
        if (!row) throw new TRPCError({ code: "NOT_FOUND" })
        return row
      } catch (err) {
        if (isUniqueViolation(err)) throw duplicate(input.name)
        throw err
      }
    }),

    // Merge `id` into `intoId`: every item tagged `id` gets `intoId` (one with
    // both keeps one), and `id` is retired as merged. Retrying is a no-op.
    merge: householdProcedure.input(mergeProductTagSchema).mutation(async ({ ctx, input }) => {
      if (input.id === input.intoId) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Can't merge a tag into itself" })
      }
      await ctx.db.transaction(async (tx) => {
        const [from] = await rows<{ deleted_at: unknown }>(
          tx,
          sql`SELECT deleted_at FROM ${tag}
              WHERE id = ${input.id} AND household_id = ${ctx.householdId}`,
        )
        if (!from) throw new TRPCError({ code: "NOT_FOUND" })
        if (from.deleted_at) return
        const intoId = await liveTagId(tx, ctx.householdId, input.intoId)
        if (!intoId || intoId === input.id) {
          throw new TRPCError({ code: "NOT_FOUND", message: "The tag to merge into is gone" })
        }
        await tx.execute(sql`
          INSERT INTO ${link} (household_id, ${itemColumn}, tag_id)
          SELECT household_id, ${itemColumn}, ${intoId} FROM ${link} WHERE tag_id = ${input.id}
          ON CONFLICT DO NOTHING`)
        await tx.execute(sql`DELETE FROM ${link} WHERE tag_id = ${input.id}`)
        await tx.execute(sql`
          UPDATE ${tag} SET deleted_at = now(), merged_into_id = ${intoId}, updated_at = now()
          WHERE id = ${input.id} AND household_id = ${ctx.householdId}`)
      })
    }),

    // Soft delete, untagging every item. Deleting a gone tag succeeds, so a
    // retried upload (or the delete that follows a merge) doesn't error.
    delete: householdProcedure.input(productTagIdSchema).mutation(async ({ ctx, input }) => {
      await ctx.db.transaction(async (tx) => {
        const [row] = await rows<{ id: string }>(
          tx,
          sql`UPDATE ${tag} SET deleted_at = now(), updated_at = now()
              WHERE id = ${input.id} AND household_id = ${ctx.householdId} AND deleted_at IS NULL
              RETURNING id`,
        )
        if (row) await tx.execute(sql`DELETE FROM ${link} WHERE tag_id = ${input.id}`)
      })
    }),

    // Tag an item. A tag that was merged lands on the tag it went into; one
    // that was deleted, or an item that's gone, is skipped rather than
    // refused, so the rest of the device's changes still upload.
    link: householdProcedure.input(linkSchema).mutation(async ({ ctx, input }) => {
      const itemId = itemIdOf(input as z.infer<L>)
      const tagId = await liveTagId(ctx.db, ctx.householdId, input.tagId)
      if (!tagId) return
      const [owned] = await rows<{ id: string }>(
        ctx.db,
        sql`SELECT id FROM ${item}
            WHERE id = ${itemId} AND household_id = ${ctx.householdId} AND deleted_at IS NULL`,
      )
      if (!owned) return
      // Nothing to do if this id or this pair already exists.
      await ctx.db.execute(sql`
        INSERT INTO ${link} (id, household_id, ${itemColumn}, tag_id)
        VALUES (${input.id}, ${ctx.householdId}, ${itemId}, ${tagId})
        ON CONFLICT DO NOTHING`)
    }),

    unlink: householdProcedure.input(productTagLinkIdSchema).mutation(async ({ ctx, input }) => {
      await ctx.db.execute(
        sql`DELETE FROM ${link} WHERE id = ${input.id} AND household_id = ${ctx.householdId}`,
      )
    }),
  })
}
