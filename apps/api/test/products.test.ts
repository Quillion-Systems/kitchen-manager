import { randomUUID } from "node:crypto"
import { TRPCError } from "@trpc/server"
import { eq } from "drizzle-orm"
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import { db } from "../src/db"
import { household, householdMember } from "../src/db/household"
import { product } from "../src/db/product"
import { user } from "../src/db/schema"
import { createCallerFactory } from "../src/trpc/init"
import { appRouter } from "../src/trpc/router"

// Integration test for the products router. Same setup shape as notes.test.ts
// — a throwaway user + household + membership, all created directly (bypassing
// Better Auth). Deleting the user cascades to household_member; the
// household_member_after_delete trigger from migration 0003 then drops the
// now-empty household + its products.
const createCaller = createCallerFactory(appRouter)

const userId = `user_test_${randomUUID()}`

beforeAll(async () => {
  await db.insert(user).values({
    id: userId,
    name: "Products Test User",
    email: `${userId}@justinthymeapp.com`,
  })
  const [h] = await db.insert(household).values({ name: "Test Kitchen" }).returning()
  if (!h) throw new Error("failed to create test household")
  await db.insert(householdMember).values({ householdId: h.id, userId })
})

afterAll(async () => {
  await db.delete(user).where(eq(user.id, userId))
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe("products router", () => {
  it("create → list returns the product; softDelete → list excludes it", async () => {
    const caller = createCaller({ db, userId })

    const created = await caller.products.create({ name: "Orange Juice" })
    expect(created.name).toBe("Orange Juice")
    expect(created.deletedAt).toBeNull()

    const afterCreate = await caller.products.list()
    expect(afterCreate.map((p) => p.id)).toContain(created.id)

    await caller.products.softDelete({ id: created.id })

    const afterDelete = await caller.products.list()
    expect(afterDelete.map((p) => p.id)).not.toContain(created.id)

    // Row is tombstoned, not removed — sync needs it.
    const rows = await db.select().from(product).where(eq(product.id, created.id))
    expect(rows[0]?.deletedAt).not.toBeNull()
  })

  it("trims leading/trailing whitespace on create", async () => {
    const caller = createCaller({ db, userId })
    const created = await caller.products.create({ name: "  Milk  " })
    expect(created.name).toBe("Milk")
    await caller.products.softDelete({ id: created.id })
  })

  it("rejects a case-insensitive duplicate name in the same household", async () => {
    const caller = createCaller({ db, userId })

    const first = await caller.products.create({ name: "Bread" })
    await expect(caller.products.create({ name: "bread" })).rejects.toThrow(TRPCError)
    await expect(caller.products.create({ name: "  BREAD  " })).rejects.toThrow(TRPCError)

    // Soft-delete frees the name — recreate should succeed.
    await caller.products.softDelete({ id: first.id })
    const second = await caller.products.create({ name: "bread" })
    expect(second.name).toBe("bread")
    await caller.products.softDelete({ id: second.id })
  })

  it("create with a client-minted id is idempotent (upsert on retry)", async () => {
    const caller = createCaller({ db, userId })
    const id = randomUUID()

    const first = await caller.products.create({ id, name: "Rice" })
    const second = await caller.products.create({ id, name: "Rice" })
    expect(first.id).toBe(id)
    expect(second.id).toBe(id)

    const rows = await db.select().from(product).where(eq(product.id, id))
    expect(rows).toHaveLength(1)

    await caller.products.softDelete({ id })
  })

  it("defaults to a food item with unknown nutrition", async () => {
    const caller = createCaller({ db, userId })
    const created = await caller.products.create({ name: "Plain Product" })
    expect(created).toMatchObject({ isNonFood: false, nutritionBasis: null, caloriesKcal: null })
  })

  it("updates only the fields provided, and clears with null", async () => {
    const caller = createCaller({ db, userId })
    const { id } = await caller.products.create({
      name: "Oats",
      nutritionBasis: "g",
      caloriesKcal: 380,
      proteinG: 13.5,
    })
    const updated = await caller.products.update({ id, isNonFood: true, caloriesKcal: null })
    expect(updated).toMatchObject({
      name: "Oats",
      isNonFood: true,
      nutritionBasis: "g",
      caloriesKcal: null,
      proteinG: 13.5,
    })
  })

  it("nutrition can be per 1 of the product's unit, which then can't be deleted", async () => {
    const caller = createCaller({ db, userId })
    const { id } = await caller.products.create({ name: "Eggs per unit" })
    const unitId = randomUUID()
    await caller.productUnits.create({ id: unitId, productId: id, name: "Large egg" })
    const updated = await caller.products.update({
      id,
      nutritionBasis: "unit",
      nutritionUnitId: unitId,
      servingSize: 2,
      caloriesKcal: 72,
    })
    expect(updated).toMatchObject({ nutritionBasis: "unit", nutritionUnitId: unitId })
    await expect(caller.productUnits.delete({ id: unitId })).rejects.toMatchObject({
      code: "CONFLICT",
    })

    // A unit without basis "unit", or basis "unit" without a unit, is refused.
    await expect(
      caller.products.update({ id, nutritionBasis: "g", nutritionUnitId: unitId }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" })
    await expect(caller.products.update({ id, nutritionUnitId: null })).rejects.toMatchObject({
      code: "BAD_REQUEST",
    })

    // Another product's unit is refused.
    const other = await caller.products.create({ name: "Other per unit" })
    await expect(
      caller.products.update({ id: other.id, nutritionBasis: "unit", nutritionUnitId: unitId }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" })

    // Back to per 100 g frees the unit.
    await caller.products.update({ id, nutritionBasis: "g", nutritionUnitId: null })
    await caller.productUnits.delete({ id: unitId })
  })

  it("an update with nothing to change is a no-op", async () => {
    const caller = createCaller({ db, userId })
    const { id } = await caller.products.create({ name: "Unchanged" })
    expect(await caller.products.update({ id })).toMatchObject({ id, name: "Unchanged" })
  })

  it("reports duplicate names and barcodes as CONFLICT", async () => {
    const caller = createCaller({ db, userId })
    await caller.products.create({ name: "Conflict A", barcode: "11111111" })
    await expect(caller.products.create({ name: "conflict a" })).rejects.toMatchObject({
      code: "CONFLICT",
    })
    await expect(
      caller.products.create({ name: "Conflict B", barcode: "11111111" }),
    ).rejects.toMatchObject({ code: "CONFLICT" })
  })

  it("barcode lookup stores nutrition, and a partial re-upload keeps it", async () => {
    const caller = createCaller({ db, userId })
    const fetchMock = vi.fn(async () =>
      Response.json({
        status: 1,
        product: {
          product_name: "Test Cola",
          serving_quantity: "330",
          serving_quantity_unit: "ml",
          nutriments: {
            "energy-kcal_100g": 44,
            sugars_100g: 10.9,
            proteins_100g: 0,
            fat_100g: -1,
            sodium_100g: 0.0428,
          },
        },
      }),
    )
    vi.stubGlobal("fetch", fetchMock)

    const result = await caller.products.lookupByBarcode({ code: "22222222" })
    if (!result.found) throw new Error("expected a hit")
    const nutrition = {
      isNonFood: false,
      nutritionBasis: "ml",
      servingSize: 330,
      caloriesKcal: 44,
      sugarG: 10.9,
      proteinG: 0,
      fatG: null,
      fiberG: null,
      sodiumMg: 42.8,
    }
    expect(result.product).toMatchObject(nutrition)

    // The scan dialogs mirror the hit into local SQLite with only a few columns,
    // which PowerSync then uploads as a create with the same id.
    const reuploaded = await caller.products.create({ id: result.product.id, name: "Test Cola" })
    expect(reuploaded).toMatchObject({ ...nutrition, barcode: "22222222" })

    await caller.products.lookupByBarcode({ code: "22222222" })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})
