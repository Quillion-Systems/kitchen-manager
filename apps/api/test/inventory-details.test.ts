import { randomUUID } from "node:crypto"
import { eq } from "drizzle-orm"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { db } from "../src/db"
import { household, householdMember } from "../src/db/household"
import { inventory } from "../src/db/inventory"
import { location } from "../src/db/location"
import { user } from "../src/db/schema"
import { unit } from "../src/db/unit"
import { createCallerFactory } from "../src/trpc/init"
import { appRouter } from "../src/trpc/router"

// Locations, opened date, price, purchase date, shelf life, and household
// currency. Two households so cross-household location ids can be checked.
const createCaller = createCallerFactory(appRouter)

const userId = `user_test_${randomUUID()}`
const otherUserId = `user_test_${randomUUID()}`
let householdId: string
let productId: string
let gramUnitId: string

async function makeUser(id: string) {
  await db.insert(user).values({ id, name: "Details Test User", email: `${id}@justinthymeapp.com` })
  const [h] = await db.insert(household).values({ name: "Test Kitchen" }).returning()
  if (!h) throw new Error("failed to create test household")
  await db.insert(householdMember).values({ householdId: h.id, userId: id })
  return h.id
}

beforeAll(async () => {
  householdId = await makeUser(userId)
  await makeUser(otherUserId)
  const p = await createCaller({ db, userId }).products.create({ name: `Milk-${randomUUID()}` })
  productId = p.id
  const [g] = await db.select().from(unit).where(eq(unit.abbreviation, "g")).limit(1)
  if (!g) throw new Error("gram unit not seeded")
  gramUnitId = g.id
})

afterAll(async () => {
  await db.delete(user).where(eq(user.id, userId))
  await db.delete(user).where(eq(user.id, otherUserId))
})

describe("locations", () => {
  it("creates idempotently and rejects a duplicate name in any case", async () => {
    const caller = createCaller({ db, userId })
    const id = randomUUID()
    await caller.locations.create({ id, name: "Garage freezer" })
    // A retried upload of the same row succeeds.
    await expect(caller.locations.create({ id, name: "Garage freezer" })).resolves.toMatchObject({
      id,
    })
    await expect(
      caller.locations.create({ id: randomUUID(), name: "garage FREEZER" }),
    ).rejects.toMatchObject({ code: "CONFLICT" })
  })

  it("renames, and deleting one leaves its items with no location", async () => {
    const caller = createCaller({ db, userId })
    const id = randomUUID()
    await caller.locations.create({ id, name: "Cellar" })
    await expect(caller.locations.rename({ id, name: "Basement" })).resolves.toMatchObject({
      name: "Basement",
    })

    const item = await caller.inventory.create({
      productId,
      qty: 1,
      unitId: gramUnitId,
      locationId: id,
    })
    expect(item.locationId).toBe(id)

    await caller.locations.delete({ id })
    const [row] = await db.select().from(inventory).where(eq(inventory.id, item.id))
    expect(row?.locationId).toBeNull()
    // Deleting again is a no-op, so a retried upload doesn't fail.
    await expect(caller.locations.delete({ id })).resolves.toBeUndefined()
  })

  it("treats another household's location as no location", async () => {
    const otherLocation = randomUUID()
    await createCaller({ db, userId: otherUserId }).locations.create({
      id: otherLocation,
      name: "Theirs",
    })
    const item = await createCaller({ db, userId }).inventory.create({
      productId,
      qty: 1,
      unitId: gramUnitId,
      locationId: otherLocation,
    })
    expect(item.locationId).toBeNull()
  })

  it("can't rename or delete another household's location", async () => {
    const id = randomUUID()
    await createCaller({ db, userId: otherUserId }).locations.create({ id, name: "Shed" })
    const caller = createCaller({ db, userId })
    await expect(caller.locations.rename({ id, name: "Mine now" })).rejects.toMatchObject({
      code: "NOT_FOUND",
    })
    await caller.locations.delete({ id })
    const [row] = await db.select().from(location).where(eq(location.id, id))
    expect(row?.name).toBe("Shed")
  })
})

describe("inventory details", () => {
  it("defaults the purchase date to now and round-trips opened date and price", async () => {
    const caller = createCaller({ db, userId })
    const before = Date.now()
    const item = await caller.inventory.create({ productId, qty: 2, unitId: gramUnitId })
    expect(Date.parse(item.purchasedAt)).toBeGreaterThanOrEqual(before - 1000)
    expect(item.openedAt).toBeNull()
    expect(item.price).toBeNull()

    const openedAt = "2026-12-01T00:00:00.000Z"
    const updated = await caller.inventory.update({ id: item.id, openedAt, price: 4.99 })
    expect(updated.openedAt).toBe(openedAt)
    expect(updated.price).toBe(4.99)

    const cleared = await caller.inventory.update({ id: item.id, openedAt: null, price: null })
    expect(cleared.openedAt).toBeNull()
    expect(cleared.price).toBeNull()
  })

  it("rejects a negative price", async () => {
    const caller = createCaller({ db, userId })
    await expect(
      caller.inventory.create({ productId, qty: 1, unitId: gramUnitId, price: -1 }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" })
  })
})

describe("product shelf life", () => {
  it("round-trips both fields and rejects zero", async () => {
    const caller = createCaller({ db, userId })
    const updated = await caller.products.update({
      id: productId,
      shelfLifeDays: 21,
      openedShelfLifeDays: 7,
    })
    expect(updated.shelfLifeDays).toBe(21)
    expect(updated.openedShelfLifeDays).toBe(7)
    await expect(caller.products.update({ id: productId, shelfLifeDays: 0 })).rejects.toMatchObject(
      { code: "BAD_REQUEST" },
    )
  })
})

describe("household currency", () => {
  it("sets the signed-in user's household currency and rejects bad codes", async () => {
    const caller = createCaller({ db, userId })
    await expect(caller.households.update({ currency: "CAD" })).resolves.toMatchObject({
      id: householdId,
      currency: "CAD",
    })
    await expect(caller.households.update({ currency: "cad" })).rejects.toMatchObject({
      code: "BAD_REQUEST",
    })
  })
})
