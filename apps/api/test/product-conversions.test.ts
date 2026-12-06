import { randomUUID } from "node:crypto"
import { eq } from "drizzle-orm"
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import { db } from "../src/db"
import { brand } from "../src/db/brand"
import { household, householdMember } from "../src/db/household"
import { inventory } from "../src/db/inventory"
import { productConversion } from "../src/db/product-conversion"
import { user } from "../src/db/schema"
import { unit } from "../src/db/unit"
import { createCallerFactory } from "../src/trpc/init"
import { appRouter } from "../src/trpc/router"

const createCaller = createCallerFactory(appRouter)

// Two households, to check one can't touch the other's rows.
const userId = `user_test_${randomUUID()}`
const strangerId = `user_test_${randomUUID()}`
const caller = createCaller({ db, userId })
const stranger = createCaller({ db, userId: strangerId })
const unitIds: Record<string, string> = {}

beforeAll(async () => {
  for (const id of [userId, strangerId]) {
    await db.insert(user).values({ id, name: "Test", email: `${id}@justinthymeapp.com` })
    const [h] = await db.insert(household).values({ name: "Test Kitchen" }).returning()
    if (!h) throw new Error("failed to create test household")
    await db.insert(householdMember).values({ householdId: h.id, userId: id })
  }
  for (const u of await caller.units.list()) unitIds[u.abbreviation] = u.id
})

afterEach(() => vi.unstubAllGlobals())

afterAll(async () => {
  await db.delete(user).where(eq(user.id, userId))
  await db.delete(user).where(eq(user.id, strangerId))
})

const conversion = (productId: string, from: string, amount: number, to: string) => ({
  id: randomUUID(),
  productId,
  fromUnitId: unitIds[from] as string,
  amount,
  toUnitId: unitIds[to] as string,
})

describe("brands", () => {
  it("creates idempotently, rejects duplicate names, and links to products", async () => {
    const input = { id: randomUUID(), name: "Barilla" }
    await caller.brands.create(input)
    await caller.brands.create(input)
    await expect(caller.brands.create({ id: randomUUID(), name: "BARILLA" })).rejects.toThrow(
      "CONFLICT",
    )

    const { id } = await caller.products.create({ name: "Penne" })
    expect((await caller.products.update({ id, brandId: input.id })).brandId).toBe(input.id)
    expect((await caller.products.update({ id, name: "Rigatoni" })).brandId).toBe(input.id)
    expect((await caller.products.update({ id, brandId: null })).brandId).toBeNull()

    const other = await stranger.products.create({ name: "Penne" })
    await expect(stranger.products.update({ id: other.id, brandId: input.id })).rejects.toThrow(
      "Unknown brand",
    )
  })
})

describe("named units", () => {
  it("creates idempotently, rejects a duplicate name per product, and renames", async () => {
    const { id: productId } = await caller.products.create({ name: "Olive oil" })
    const bottle = { id: randomUUID(), productId, name: "bottle" }
    await caller.productUnits.create(bottle)
    await caller.productUnits.create(bottle)
    await expect(
      caller.productUnits.create({ id: randomUUID(), productId, name: "Bottle" }),
    ).rejects.toMatchObject({ code: "CONFLICT" })
    // Another product can have its own "bottle".
    const { id: vinegar } = await caller.products.create({ name: "Vinegar" })
    await caller.productUnits.create({ id: randomUUID(), productId: vinegar, name: "bottle" })

    await expect(caller.productUnits.rename({ id: bottle.id, name: "tin" })).resolves.toMatchObject(
      { name: "tin" },
    )
    // Named units never appear in the standard list.
    expect((await caller.units.list()).some((u) => u.name === "tin")).toBe(false)
  })

  it("is private to the household and can't be used by another product", async () => {
    const { id: productId } = await caller.products.create({ name: "Rice" })
    const bag = { id: randomUUID(), productId, name: "big bag" }
    await expect(stranger.productUnits.create(bag)).rejects.toThrow("NOT_FOUND")
    await caller.productUnits.create(bag)
    await expect(stranger.productUnits.rename({ id: bag.id, name: "mine" })).rejects.toThrow(
      "NOT_FOUND",
    )

    const { id: other } = await caller.products.create({ name: "Beans" })
    await expect(
      caller.productConversions.create({
        id: randomUUID(),
        productId: other,
        fromUnitId: bag.id,
        amount: 1,
        toUnitId: unitIds.kg as string,
      }),
    ).rejects.toThrow("Unknown unit")
  })

  it("deleting removes its conversions, but not while inventory uses it", async () => {
    const { id: productId } = await caller.products.create({ name: "Juice" })
    const carton = { id: randomUUID(), productId, name: "carton" }
    await caller.productUnits.create(carton)
    const row = {
      id: randomUUID(),
      productId,
      fromUnitId: carton.id,
      amount: 1,
      toUnitId: unitIds.L as string,
    }
    await caller.productConversions.create(row)

    const item = await caller.inventory.create({ productId, qty: 2, unitId: carton.id })
    await expect(caller.productUnits.delete({ id: carton.id })).rejects.toThrow("still uses")

    await caller.inventory.softDelete({ id: item.id })
    await db.delete(inventory).where(eq(inventory.id, item.id))
    await caller.productUnits.delete({ id: carton.id })
    await caller.productUnits.delete({ id: carton.id })
    expect(
      await db.select().from(productConversion).where(eq(productConversion.id, row.id)),
    ).toHaveLength(0)
  })
})

describe("product conversions", () => {
  it("accepts named and standard units on either side, one row per pair", async () => {
    const { id: productId } = await caller.products.create({ name: "Beer" })
    const bottle = { id: randomUUID(), productId, name: "bottle" }
    const caseUnit = { id: randomUUID(), productId, name: "case" }
    await caller.productUnits.create(bottle)
    await caller.productUnits.create(caseUnit)

    const make = (from: string, amount: number, to: string) => ({
      id: randomUUID(),
      productId,
      fromUnitId: from,
      amount,
      toUnitId: to,
    })
    const perBottle = make(bottle.id, 355, unitIds.mL as string)
    await caller.productConversions.create(perBottle)
    await caller.productConversions.create(perBottle)
    await caller.productConversions.create(make(caseUnit.id, 24, bottle.id))
    await expect(
      caller.productConversions.create(make(bottle.id, 330, unitIds.mL as string)),
    ).rejects.toThrow("CONFLICT")

    await caller.productConversions.delete({ id: perBottle.id })
    await caller.productConversions.delete({ id: perBottle.id })
    await caller.productConversions.create(make(bottle.id, 330, unitIds.mL as string))
  })

  it("rejects standard units that already convert, and other households", async () => {
    const { id } = await caller.products.create({ name: "Flour" })
    await expect(caller.productConversions.create(conversion(id, "kg", 5, "g"))).rejects.toThrow(
      "already convert",
    )
    await expect(
      stranger.productConversions.create(conversion(id, "cup", 120, "g")),
    ).rejects.toThrow("NOT_FOUND")

    const cup = conversion(id, "cup", 120, "g")
    await caller.productConversions.create(cup)
    await stranger.productConversions.delete({ id: cup.id })
    const rows = await db.select().from(productConversion).where(eq(productConversion.id, cup.id))
    expect(rows).toHaveLength(1)
  })
})

describe("barcode lookup", () => {
  it("saves the brand and package size, reusing an existing brand", async () => {
    const scan = async (code: string, name: string, brands: string) => {
      const product = {
        product_name: name,
        brands,
        product_quantity: "500",
        product_quantity_unit: "g",
      }
      vi.stubGlobal("fetch", async () => Response.json({ status: 1, product }))
      const result = await caller.products.lookupByBarcode({ code })
      if (!result.found) throw new Error("expected a hit")
      return result.product
    }
    const first = await scan("11111111", "Fusilli", "De Cecco")
    const second = await scan("22222222", "Linguine", "DE CECCO")
    expect(second.brandId).toBe(first.brandId)

    const [saved] = await db
      .select()
      .from(brand)
      .where(eq(brand.id, first.brandId as string))
    expect(saved?.name).toBe("De Cecco")

    // The package size becomes a named unit "Package" = 500 g.
    const [size] = await db
      .select({
        amount: productConversion.amount,
        toUnitId: productConversion.toUnitId,
        from: unit,
      })
      .from(productConversion)
      .innerJoin(unit, eq(unit.id, productConversion.fromUnitId))
      .where(eq(productConversion.productId, first.id))
    expect(size).toMatchObject({ amount: 500, toUnitId: unitIds.g })
    expect(size?.from).toMatchObject({ name: "Package", category: "product", productId: first.id })
  })
})
