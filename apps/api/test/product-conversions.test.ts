import { randomUUID } from "node:crypto"
import { eq } from "drizzle-orm"
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import { db } from "../src/db"
import { brand } from "../src/db/brand"
import { household, householdMember } from "../src/db/household"
import { productConversion } from "../src/db/product-conversion"
import { user } from "../src/db/schema"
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

describe("product conversions", () => {
  it("creates and deletes idempotently, one per product and unit", async () => {
    const { id } = await caller.products.create({ name: "Eggs" })
    const dozen = conversion(id, "pkg", 12, "ea")
    await caller.productConversions.create(dozen)
    await caller.productConversions.create(dozen)
    await caller.productConversions.create(conversion(id, "ea", 50, "g"))
    await expect(caller.productConversions.create(conversion(id, "pkg", 6, "ea"))).rejects.toThrow(
      "CONFLICT",
    )

    await caller.productConversions.delete({ id: dozen.id })
    await caller.productConversions.delete({ id: dozen.id })
    await caller.productConversions.create(conversion(id, "pkg", 6, "ea"))
  })

  it("rejects same-category units and other households", async () => {
    const { id } = await caller.products.create({ name: "Flour" })
    await expect(caller.productConversions.create(conversion(id, "kg", 5, "g"))).rejects.toThrow(
      "different categories",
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

    const [size] = await db
      .select()
      .from(productConversion)
      .where(eq(productConversion.productId, first.id))
    expect(size).toMatchObject({
      fromUnitId: unitIds.pkg,
      amount: 500,
      toUnitId: unitIds.g,
    })
  })
})
