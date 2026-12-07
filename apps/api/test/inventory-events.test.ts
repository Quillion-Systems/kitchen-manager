import { randomUUID } from "node:crypto"
import { eq } from "drizzle-orm"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { db } from "../src/db"
import { household, householdMember } from "../src/db/household"
import { inventoryEvent } from "../src/db/inventory-event"
import { user } from "../src/db/schema"
import { unit } from "../src/db/unit"
import { createCallerFactory } from "../src/trpc/init"
import { appRouter } from "../src/trpc/router"

// The inventory history log. Two households so cross-household access can be
// checked.
const createCaller = createCallerFactory(appRouter)

const userId = `user_test_${randomUUID()}`
const otherUserId = `user_test_${randomUUID()}`
let productId: string
let otherProductId: string
let gramUnitId: string

async function makeUser(id: string) {
  await db.insert(user).values({ id, name: "History Test User", email: `${id}@justinthymeapp.com` })
  const [h] = await db.insert(household).values({ name: "Test Kitchen" }).returning()
  if (!h) throw new Error("failed to create test household")
  await db.insert(householdMember).values({ householdId: h.id, userId: id })
}

beforeAll(async () => {
  await makeUser(userId)
  await makeUser(otherUserId)
  productId = (await createCaller({ db, userId }).products.create({ name: `Rice-${randomUUID()}` }))
    .id
  otherProductId = (
    await createCaller({ db, userId }).products.create({ name: `Oats-${randomUUID()}` })
  ).id
  const [g] = await db.select().from(unit).where(eq(unit.abbreviation, "g")).limit(1)
  if (!g) throw new Error("gram unit not seeded")
  gramUnitId = g.id
})

afterAll(async () => {
  await db.delete(user).where(eq(user.id, userId))
  await db.delete(user).where(eq(user.id, otherUserId))
})

const newItem = () =>
  createCaller({ db, userId }).inventory.create({ productId, qty: 1000, unitId: gramUnitId })

describe("inventory events", () => {
  it("logs a use idempotently, attributed to the user", async () => {
    const caller = createCaller({ db, userId })
    const item = await newItem()
    const id = randomUUID()
    const event = { id, inventoryId: item.id, kind: "used" as const, qty: 200, unitId: gramUnitId }
    await expect(caller.inventoryEvents.create(event)).resolves.toMatchObject({
      qty: 200,
      userId,
    })
    // A retried upload doesn't log it twice.
    await caller.inventoryEvents.create(event)
    const rows = await db
      .select()
      .from(inventoryEvent)
      .where(eq(inventoryEvent.inventoryId, item.id))
    expect(rows).toHaveLength(1)
  })

  it("checks the fields each kind takes", async () => {
    const caller = createCaller({ db, userId })
    const item = await newItem()
    const base = { inventoryId: item.id, unitId: gramUnitId }
    const bad = [
      { ...base, kind: "used" as const, qty: 0 },
      { ...base, kind: "used" as const, qty: -1 },
      { ...base, kind: "adjusted" as const, qty: 0 },
      { ...base, kind: "opened" as const, qty: 1 },
      { ...base, kind: "used" as const, qty: 1, reason: "spoiled" as const },
    ]
    for (const event of bad) {
      await expect(
        caller.inventoryEvents.create({ id: randomUUID(), ...event }),
      ).rejects.toMatchObject({ code: "BAD_REQUEST" })
    }
    await expect(
      caller.inventoryEvents.create({
        id: randomUUID(),
        ...base,
        kind: "wasted",
        qty: 50,
        reason: "spoiled",
      }),
    ).resolves.toMatchObject({ reason: "spoiled" })
    await expect(
      caller.inventoryEvents.create({ id: randomUUID(), ...base, kind: "adjusted", qty: -30 }),
    ).resolves.toMatchObject({ qty: -30 })
    await expect(
      caller.inventoryEvents.create({ id: randomUUID(), inventoryId: item.id, kind: "opened" }),
    ).resolves.toMatchObject({ qty: null, unitId: null })
  })

  it("accepts the product's named units but not another product's", async () => {
    const caller = createCaller({ db, userId })
    const item = await newItem()
    const bag = randomUUID()
    const otherBag = randomUUID()
    await caller.productUnits.create({ id: bag, productId, name: "Big bag" })
    await caller.productUnits.create({ id: otherBag, productId: otherProductId, name: "Big bag" })
    await expect(
      caller.inventoryEvents.create({
        id: randomUUID(),
        inventoryId: item.id,
        kind: "used",
        qty: 0.5,
        unitId: bag,
      }),
    ).resolves.toMatchObject({ unitId: bag })
    await expect(
      caller.inventoryEvents.create({
        id: randomUUID(),
        inventoryId: item.id,
        kind: "used",
        qty: 0.5,
        unitId: otherBag,
      }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" })
    // A named unit in the history can't be deleted.
    await expect(caller.productUnits.delete({ id: bag })).rejects.toMatchObject({
      code: "CONFLICT",
    })
  })

  it("moves to an unknown location as no location", async () => {
    const caller = createCaller({ db, userId })
    const item = await newItem()
    await expect(
      caller.inventoryEvents.create({
        id: randomUUID(),
        inventoryId: item.id,
        kind: "moved",
        locationId: randomUUID(),
      }),
    ).resolves.toMatchObject({ locationId: null })
  })

  it("edits and removes an entry", async () => {
    const caller = createCaller({ db, userId })
    const item = await newItem()
    const id = randomUUID()
    await caller.inventoryEvents.create({
      id,
      inventoryId: item.id,
      kind: "used",
      qty: 300,
      unitId: gramUnitId,
    })
    await expect(caller.inventoryEvents.update({ id, qty: 100 })).resolves.toMatchObject({
      qty: 100,
    })
    await expect(caller.inventoryEvents.update({ id, qty: -1 })).rejects.toMatchObject({
      code: "BAD_REQUEST",
    })
    await expect(caller.inventoryEvents.update({ id, reason: "expired" })).rejects.toMatchObject({
      code: "BAD_REQUEST",
    })
    await caller.inventoryEvents.softDelete({ id })
    // Removing again succeeds, so a retried upload doesn't fail.
    await expect(caller.inventoryEvents.softDelete({ id })).resolves.toBeUndefined()
    const [row] = await db.select().from(inventoryEvent).where(eq(inventoryEvent.id, id))
    expect(row?.deletedAt).not.toBeNull()
    await expect(caller.inventoryEvents.update({ id, qty: 5 })).rejects.toMatchObject({
      code: "NOT_FOUND",
    })
  })

  it("deleting the item removes its history too", async () => {
    const caller = createCaller({ db, userId })
    const item = await newItem()
    const id = randomUUID()
    await caller.inventoryEvents.create({ id, inventoryId: item.id, kind: "opened" })
    await caller.inventory.softDelete({ id: item.id })
    const [row] = await db.select().from(inventoryEvent).where(eq(inventoryEvent.id, id))
    expect(row?.deletedAt).not.toBeNull()
    // No new entries on a deleted item.
    await expect(
      caller.inventoryEvents.create({ id: randomUUID(), inventoryId: item.id, kind: "opened" }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" })
  })

  it("can't touch another household's items or entries", async () => {
    const item = await newItem()
    const id = randomUUID()
    await createCaller({ db, userId }).inventoryEvents.create({
      id,
      inventoryId: item.id,
      kind: "opened",
    })
    const other = createCaller({ db, userId: otherUserId })
    await expect(
      other.inventoryEvents.create({ id: randomUUID(), inventoryId: item.id, kind: "opened" }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" })
    await other.inventoryEvents.softDelete({ id })
    const [row] = await db.select().from(inventoryEvent).where(eq(inventoryEvent.id, id))
    expect(row?.deletedAt).toBeNull()
    // Re-sending someone else's id doesn't hand back their row.
    await expect(
      other.inventoryEvents.create({ id, inventoryId: item.id, kind: "opened" }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" })
  })
})
