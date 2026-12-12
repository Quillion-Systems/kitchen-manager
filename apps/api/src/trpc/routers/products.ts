import { TRPCError } from "@trpc/server"
import { and, asc, eq, isNull, sql } from "drizzle-orm"
import { brand } from "../../db/brand"
import { product } from "../../db/product"
import { productConversion } from "../../db/product-conversion"
import { unit } from "../../db/unit"
import {
  type BarcodeLookupResult,
  barcodeLookupInputSchema,
  type Nutrition,
  newProductSchema,
  type Product,
  type ProductSource,
  productIdSchema,
  updateProductSchema,
} from "../../domain"
import { lookupBarcodeOnOFF, type OffLookupHit } from "../../openFoodFacts"
import type { Context } from "../context"
import { householdProcedure, router } from "../init"
import { refreshPlannedName } from "./meal-plan"
import { detachDeletedProduct } from "./recipes"

// Map a DB row to the wire/domain Product: drop the DB-only `householdId`, and
// convert timestamptz Dates to ISO strings so the shape matches
// @kitchen-manager/validation's productSchema.
function toProduct(row: typeof product.$inferSelect): Product {
  return {
    id: row.id,
    name: row.name,
    brandId: row.brandId,
    barcode: row.barcode,
    source: row.source as ProductSource,
    isNonFood: row.isNonFood,
    nutritionBasis: row.nutritionBasis as Nutrition["nutritionBasis"],
    nutritionUnitId: row.nutritionUnitId,
    servingSize: row.servingSize,
    caloriesKcal: row.caloriesKcal,
    proteinG: row.proteinG,
    carbsG: row.carbsG,
    sugarG: row.sugarG,
    fiberG: row.fiberG,
    fatG: row.fatG,
    saturatedFatG: row.saturatedFatG,
    sodiumMg: row.sodiumMg,
    shelfLifeDays: row.shelfLifeDays,
    openedShelfLifeDays: row.openedShelfLifeDays,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    deletedAt: row.deletedAt ? row.deletedAt.toISOString() : null,
  }
}

// Postgres error code for a unique_violation, used to translate the DB-level
// duplicate-name error into a friendlier TRPC CONFLICT.
const PG_UNIQUE_VIOLATION = "23505"

// Drizzle wraps driver errors in DrizzleQueryError, so the Postgres code lives
// on `cause`.
function pgCode(err: unknown) {
  const { code, cause } = (err ?? {}) as { code?: string; cause?: { code?: string } }
  return cause?.code ?? code
}
function isUniqueViolation(err: unknown): boolean {
  return pgCode(err) === PG_UNIQUE_VIOLATION
}

// A check constraint failed: nutrition basis "unit" without a unit, or a unit
// with another basis.
const PG_CHECK_VIOLATION = "23514"
const badNutrition = () =>
  new TRPCError({
    code: "BAD_REQUEST",
    message: 'Nutrition per unit needs basis "unit" and a unit, together',
  })

// Blank barcodes become null; undefined stays undefined ("not provided").
function normalizeBarcode(barcode: string | null | undefined) {
  return barcode === undefined ? undefined : barcode?.trim() || null
}

function conflictError(name: string | undefined) {
  return new TRPCError({
    code: "CONFLICT",
    message: name
      ? `A product named "${name}" or with the same barcode already exists in this household`
      : "A product with the same barcode already exists in this household",
  })
}

// "Per 1 [unit]" nutrition must name a standard unit or one of this product's
// own named units. The DB's product_nutrition_unit_check keeps basis "unit" and
// the unit together (a partial update may send only one of them).
async function checkNutritionUnit(
  ctx: Context & { householdId: string },
  productId: string | undefined,
  unitId: string | null | undefined,
) {
  if (!unitId) return
  const [found] = await ctx.db
    .select({ productId: unit.productId, householdId: unit.householdId })
    .from(unit)
    .where(eq(unit.id, unitId))
  const ok =
    found &&
    (found.productId === null ||
      (found.productId === productId && found.householdId === ctx.householdId))
  if (!ok) throw new TRPCError({ code: "BAD_REQUEST", message: "Unknown nutrition unit" })
}

type Tx = Parameters<Parameters<Context["db"]["transaction"]>[0]>[0]

// Cache an Open Food Facts hit: the product, its brand, and its package size.
async function insertLookupHit(tx: Tx, householdId: string, code: string, hit: OffLookupHit) {
  let brandId: string | undefined
  if (hit.brand) {
    await tx.insert(brand).values({ householdId, name: hit.brand }).onConflictDoNothing()
    const [found] = await tx
      .select({ id: brand.id })
      .from(brand)
      .where(
        and(eq(brand.householdId, householdId), sql`lower(${brand.name}) = lower(${hit.brand})`),
      )
    brandId = found?.id
  }

  const [row] = await tx
    .insert(product)
    .values({
      householdId,
      name: hit.name,
      brandId,
      barcode: code,
      source: "open_food_facts",
      ...hit.nutrition,
    })
    .returning()

  // The package size becomes a named unit "Package" with one conversion.
  if (row && hit.packageSize) {
    const [toUnit] = await tx
      .select({ id: unit.id })
      .from(unit)
      .where(and(eq(unit.abbreviation, hit.packageSize.unit), isNull(unit.productId)))
    if (toUnit) {
      const [pkg] = await tx
        .insert(unit)
        .values({
          name: "Package",
          abbreviation: "Package",
          category: "product",
          toBaseFactor: "1",
          householdId,
          productId: row.id,
        })
        .returning({ id: unit.id })
      if (pkg) {
        await tx.insert(productConversion).values({
          householdId,
          productId: row.id,
          fromUnitId: pkg.id,
          amount: hit.packageSize.amount,
          toUnitId: toUnit.id,
        })
      }
    }
  }
  return row
}

// Every query is scoped to ctx.householdId, so ownership is enforced in the
// WHERE clause and never trusted from input. Reads exclude tombstones — the
// row stays in the table for sync but never surfaces.
export const productsRouter = router({
  list: householdProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db
      .select()
      .from(product)
      .where(and(eq(product.householdId, ctx.householdId), isNull(product.deletedAt)))
      .orderBy(asc(sql`lower(${product.name})`))
    return rows.map(toProduct)
  }),

  // The client may mint the id (PowerSync offline creates); fall back to the
  // DB default when absent. Names are trimmed here so " Orange Juice " and
  // "Orange Juice" collide under the (household_id, lower(name)) unique
  // index. Retried uploads (same id, PowerSync recovering a lost ack) upsert
  // — setWhere scopes the conflict update to the owner so a guessed id can
  // never overwrite another household's row. Fields the client didn't send are
  // undefined, which Drizzle skips: the upsert leaves them as they are, so a
  // device re-uploading a partial row can't wipe nutrition data.
  create: householdProcedure.input(newProductSchema).mutation(async ({ ctx, input }) => {
    const { id, ...fields } = input
    const name = input.name.trim()
    if (!name) throw new TRPCError({ code: "BAD_REQUEST", message: "Name is required" })
    await checkNutritionUnit(ctx, id, input.nutritionUnitId)
    const set = { ...fields, name, barcode: normalizeBarcode(input.barcode) }
    const values = { householdId: ctx.householdId, ...set }
    try {
      const [row] = id
        ? await ctx.db
            .insert(product)
            .values({ id, ...values })
            .onConflictDoUpdate({
              target: product.id,
              set,
              setWhere: eq(product.householdId, ctx.householdId),
            })
            .returning()
        : await ctx.db.insert(product).values(values).returning()
      if (!row) throw new TRPCError({ code: "CONFLICT" })
      return toProduct(row)
    } catch (err) {
      if (isUniqueViolation(err)) throw conflictError(name)
      if (pgCode(err) === PG_CHECK_VIOLATION) throw badNutrition()
      throw err
    }
  }),

  // Barcode lookup: check our household catalog first; on a miss fall back to
  // Open Food Facts and cache the hit as a product row so the second scan is
  // instant. External errors (timeout, 5xx, parsing) swallow to { found:
  // false } so the UI can always fall through to manual-add — never block the
  // user on an external dependency.
  lookupByBarcode: householdProcedure
    .input(barcodeLookupInputSchema)
    .mutation(async ({ ctx, input }): Promise<BarcodeLookupResult> => {
      const code = input.code.trim()

      // 1. Local cache hit? Scoped to the household + non-tombstoned rows.
      const [existing] = await ctx.db
        .select()
        .from(product)
        .where(
          and(
            eq(product.householdId, ctx.householdId),
            eq(product.barcode, code),
            isNull(product.deletedAt),
          ),
        )
        .limit(1)
      if (existing) return { found: true, product: toProduct(existing) }

      // 2. External lookup. Any error here is a miss, not a failure — the UI
      // will offer the user a manual-add path with the code pre-filled.
      let hit: Awaited<ReturnType<typeof lookupBarcodeOnOFF>> = null
      try {
        hit = await lookupBarcodeOnOFF(code)
      } catch (err) {
        // Preserve the error on the server log so we can see upstream
        // outages, but hide it from the client.
        console.error("[barcode-lookup] OFF fetch failed", { code, err })
      }
      if (!hit) return { found: false, code }

      // 3. Cache the hit by creating a product row. If a name collision
      // happens (user already had an item named this), surface as a hit so
      // the client can route to the existing row — no new row created.
      try {
        const row = await ctx.db.transaction((tx) =>
          insertLookupHit(tx, ctx.householdId, code, hit),
        )
        if (!row) return { found: false, code }
        return { found: true, product: toProduct(row) }
      } catch (err) {
        if (isUniqueViolation(err)) {
          // Either the same (household, barcode) was inserted concurrently
          // (race on repeat scan) OR the name clashed with an existing row.
          // Either way, re-fetch by barcode first; fall back to name match.
          const [byBarcode] = await ctx.db
            .select()
            .from(product)
            .where(
              and(
                eq(product.householdId, ctx.householdId),
                eq(product.barcode, code),
                isNull(product.deletedAt),
              ),
            )
            .limit(1)
          if (byBarcode) return { found: true, product: toProduct(byBarcode) }

          const [byName] = await ctx.db
            .select()
            .from(product)
            .where(
              and(
                eq(product.householdId, ctx.householdId),
                sql`lower(${product.name}) = lower(${hit.name})`,
                isNull(product.deletedAt),
              ),
            )
            .limit(1)
          if (byName) return { found: true, product: toProduct(byName) }
        }
        throw err
      }
    }),

  update: householdProcedure.input(updateProductSchema).mutation(async ({ ctx, input }) => {
    const { id, ...fields } = input
    const name = input.name?.trim()
    if (name === "") throw new TRPCError({ code: "BAD_REQUEST", message: "Name is required" })
    await checkNutritionUnit(ctx, id, input.nutritionUnitId)
    if (input.brandId) {
      const [owned] = await ctx.db
        .select({ id: brand.id })
        .from(brand)
        .where(and(eq(brand.id, input.brandId), eq(brand.householdId, ctx.householdId)))
      if (!owned) throw new TRPCError({ code: "BAD_REQUEST", message: "Unknown brand" })
    }
    const values = { ...fields, name, barcode: normalizeBarcode(input.barcode) }
    // A device can upload a change with no product fields in it (only its
    // tags changed). That's a no-op, not an error: an error here would stall
    // the device's upload queue.
    const changed = Object.values(values).some((v) => v !== undefined)
    if (!changed) {
      const [row] = await ctx.db
        .select()
        .from(product)
        .where(
          and(
            eq(product.id, id),
            eq(product.householdId, ctx.householdId),
            isNull(product.deletedAt),
          ),
        )
      if (!row) throw new TRPCError({ code: "NOT_FOUND" })
      return toProduct(row)
    }
    try {
      const [row] = await ctx.db
        .update(product)
        .set(values)
        .where(
          and(
            eq(product.id, id),
            eq(product.householdId, ctx.householdId),
            isNull(product.deletedAt),
          ),
        )
        .returning()
      if (!row) throw new TRPCError({ code: "NOT_FOUND" })
      if (input.name !== undefined) {
        await refreshPlannedName(ctx.db, { productId: row.id }, row.name)
      }
      return toProduct(row)
    } catch (err) {
      if (isUniqueViolation(err)) throw conflictError(name)
      if (pgCode(err) === PG_CHECK_VIOLATION) throw badNutrition()
      throw err
    }
  }),

  // Soft delete: stamp deletedAt, don't remove the row. The unique index is
  // partial (WHERE deleted_at IS NULL), so this frees the name for reuse.
  // Recipes using it are detached in the same transaction (see recipes.ts).
  softDelete: householdProcedure.input(productIdSchema).mutation(async ({ ctx, input }) => {
    const row = await ctx.db.transaction(async (tx) => {
      const [deleted] = await tx
        .update(product)
        .set({ deletedAt: new Date() })
        .where(
          and(
            eq(product.id, input.id),
            eq(product.householdId, ctx.householdId),
            isNull(product.deletedAt),
          ),
        )
        .returning()
      if (deleted) await detachDeletedProduct(tx, ctx.householdId, deleted.id, deleted.name)
      return deleted
    })
    if (!row) throw new TRPCError({ code: "NOT_FOUND" })
    return toProduct(row)
  }),
})
