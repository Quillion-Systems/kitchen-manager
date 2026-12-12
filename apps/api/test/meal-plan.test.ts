import { randomUUID } from "node:crypto"
import { eq } from "drizzle-orm"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { db } from "../src/db"
import { household, householdMember } from "../src/db/household"
import { mealPlanEntry, mealSlot } from "../src/db/meal-plan"
import { user } from "../src/db/schema"
import { createCallerFactory } from "../src/trpc/init"
import { appRouter } from "../src/trpc/router"

const createCaller = createCallerFactory(appRouter)
const userId = `user_test_${randomUUID()}`
const housemateId = `user_test_${randomUUID()}`
const otherUserId = `user_test_${randomUUID()}`
let homeId = ""

async function makeUser(id: string) {
  await db.insert(user).values({ id, name: id, email: `${id}@justinthymeapp.com` })
}

async function makeHousehold(name: string) {
  const [h] = await db.insert(household).values({ name }).returning()
  if (!h) throw new Error("failed to create test household")
  return h.id
}

beforeAll(async () => {
  await makeUser(userId)
  await makeUser(housemateId)
  await makeUser(otherUserId)
  homeId = await makeHousehold("Plan Kitchen")
  await db.insert(householdMember).values([
    { householdId: homeId, userId },
    { householdId: homeId, userId: housemateId },
  ])
  await db
    .insert(householdMember)
    .values({ householdId: await makeHousehold("Other Kitchen"), userId: otherUserId })
})

afterAll(async () => {
  for (const id of [userId, housemateId, otherUserId]) {
    await db.delete(user).where(eq(user.id, id))
  }
})

const me = () => createCaller({ db, userId })
const housemate = () => createCaller({ db, userId: housemateId })
const other = () => createCaller({ db, userId: otherUserId })

async function slot(name: string, position = 0) {
  const id = randomUUID()
  await me().mealSlots.create({ id, name, position })
  return id
}

async function entryRow(id: string) {
  const [row] = await db.select().from(mealPlanEntry).where(eq(mealPlanEntry.id, id))
  return row
}

async function plan(fields: Partial<Parameters<ReturnType<typeof me>["mealPlan"]["create"]>[0]>) {
  const id = randomUUID()
  await me().mealPlan.create({
    id,
    personal: false,
    date: "2026-12-14",
    name: "Leftovers",
    ...fields,
  })
  return id
}

describe("meal slots", () => {
  it("creates, renames and reorders; names are unique per household", async () => {
    const id = await slot("Brunch", 5)
    await me().mealSlots.create({ id, name: "Brunch", position: 5 }) // retry
    await expect(me().mealSlots.create({ id: randomUUID(), name: "brunch" })).rejects.toThrow(
      /already a meal called/,
    )
    // Another household can use the same name.
    await other().mealSlots.create({ id: randomUUID(), name: "Brunch" })
    await me().mealSlots.update({ id, name: "Late brunch", position: 1 })
    const [row] = await db.select().from(mealSlot).where(eq(mealSlot.id, id))
    expect(row).toMatchObject({ name: "Late brunch", position: 1, householdId: homeId })
    await expect(other().mealSlots.update({ id, name: "Mine" })).rejects.toThrow()
  })

  it("renaming refreshes the saved slot name on entries", async () => {
    const id = await slot("Tea")
    const entry = await plan({ slotId: id })
    expect((await entryRow(entry))?.slotName).toBe("Tea")
    await me().mealSlots.update({ id, name: "Afternoon tea" })
    expect((await entryRow(entry))?.slotName).toBe("Afternoon tea")
  })

  it("deleting a slot moves household entries to Other; personal ones keep the name", async () => {
    const id = await slot("Supper")
    const shared = await plan({ slotId: id })
    const mine = await plan({ slotId: id, personal: true })
    await me().mealSlots.delete({ id })
    await me().mealSlots.delete({ id }) // retry
    expect(await entryRow(shared)).toMatchObject({ slotId: null, slotName: null })
    expect(await entryRow(mine)).toMatchObject({ slotId: null, slotName: "Supper" })
  })
})

describe("meal plan entries", () => {
  it("puts a note on the household plan; retries are no-ops", async () => {
    const id = await plan({ name: "  Eating out " })
    await me().mealPlan.create({ id, personal: false, date: "2026-12-14", name: "Eating out" })
    expect(await entryRow(id)).toMatchObject({
      householdId: homeId,
      ownerId: null,
      addedBy: userId,
      date: "2026-12-14",
      name: "Eating out",
      slotId: null,
    })
    // A housemate can change and remove household entries.
    await housemate().mealPlan.update({ id, date: "2026-12-15" })
    expect((await entryRow(id))?.date).toBe("2026-12-15")
    // Another household can't.
    await expect(other().mealPlan.update({ id, name: "Mine" })).rejects.toThrow()
    await other().mealPlan.delete({ id })
    expect(await entryRow(id)).toBeDefined()
    await housemate().mealPlan.delete({ id })
    expect(await entryRow(id)).toBeUndefined()
  })

  it("keeps personal entries to their owner", async () => {
    const id = await plan({ personal: true, name: "Protein shake" })
    expect(await entryRow(id)).toMatchObject({ ownerId: userId, householdId: null, addedBy: null })
    await expect(housemate().mealPlan.update({ id, name: "Mine" })).rejects.toThrow()
    await housemate().mealPlan.delete({ id })
    expect(await entryRow(id)).toBeDefined()
    await me().mealPlan.update({ id, name: "Two shakes" })
    expect((await entryRow(id))?.name).toBe("Two shakes")
  })

  it("refuses dates that don't exist", async () => {
    await expect(plan({ date: "2026-02-30" })).rejects.toThrow()
    await expect(plan({ date: "14/12/2026" })).rejects.toThrow()
  })

  it("plans a recipe under its title, and turns it into a note when the recipe goes", async () => {
    const recipeId = randomUUID()
    await me().recipes.create({ id: recipeId, title: "Bolognese", servings: 4 })
    const id = await plan({ recipeId, name: "whatever the device had", servings: 2 })
    expect(await entryRow(id)).toMatchObject({ recipeId, name: "Bolognese", servings: 2 })
    await me().recipes.update({ id: recipeId, title: "Spaghetti bolognese" })
    expect((await entryRow(id))?.name).toBe("Spaghetti bolognese")
    await me().recipes.delete({ id: recipeId })
    expect(await entryRow(id)).toMatchObject({ recipeId: null, name: "Spaghetti bolognese" })
    // A device that hadn't heard yet saves it as a note.
    const late = await plan({ recipeId, name: "Bolognese" })
    expect(await entryRow(late)).toMatchObject({ recipeId: null, name: "Spaghetti bolognese" })
  })

  it("plans a product with its own unit, kept as a label when the product goes", async () => {
    const productId = randomUUID()
    await me().products.create({ id: productId, name: "Yogurt" })
    const cup = randomUUID()
    await me().productUnits.create({ id: cup, productId, name: "tub" })
    const id = await plan({ productId, amount: 1, unitId: cup, name: "Yogurt" })
    expect(await entryRow(id)).toMatchObject({ productId, unitId: cup, unitName: "tub" })
    await me().products.update({ id: productId, name: "Greek yogurt" })
    expect((await entryRow(id))?.name).toBe("Greek yogurt")
    await me().products.softDelete({ id: productId })
    expect(await entryRow(id)).toMatchObject({
      productId: null,
      unitId: null,
      unitName: "tub",
      name: "Greek yogurt",
      amount: 1,
    })
  })

  it("keeps a deleted product unit's name", async () => {
    const productId = randomUUID()
    await me().products.create({ id: productId, name: "Bagels" })
    const bag = randomUUID()
    await me().productUnits.create({ id: bag, productId, name: "bag" })
    const id = await plan({ productId, amount: 2, unitId: bag, name: "Bagels" })
    await me().productUnits.delete({ id: bag })
    expect(await entryRow(id)).toMatchObject({ productId, unitId: null, unitName: "bag" })
  })

  it("refuses another product's own unit, and other households' recipes and products", async () => {
    const a = randomUUID()
    const b = randomUUID()
    await me().products.create({ id: a, name: "Bread" })
    await me().products.create({ id: b, name: "Rolls" })
    const slice = randomUUID()
    await me().productUnits.create({ id: slice, productId: a, name: "slice" })
    await expect(plan({ productId: b, unitId: slice, name: "Rolls" })).rejects.toThrow(/own unit/)
    const theirs = randomUUID()
    await other().recipes.create({ id: theirs, title: "Secret soup", servings: 2 })
    await expect(plan({ recipeId: theirs, name: "Secret soup" })).rejects.toThrow(/Unknown recipe/)
    await expect(plan({ recipeId: theirs, productId: a, name: "Both" })).rejects.toThrow()
  })

  it("drops a slot that's gone or belongs to another household into Other", async () => {
    const theirSlot = randomUUID()
    await other().mealSlots.create({ id: theirSlot, name: "Their lunch" })
    const id = await plan({ slotId: theirSlot, slotName: "Their lunch" })
    expect((await entryRow(id))?.slotId).toBeNull()
  })

  it("leaves a personal plan alone when its owner moves household", async () => {
    const mover = `user_test_${randomUUID()}`
    await makeUser(mover)
    const oldHome = await makeHousehold("Old flat")
    await db.insert(householdMember).values({ householdId: oldHome, userId: mover })
    const as = () => createCaller({ db, userId: mover })
    const recipeId = randomUUID()
    await as().recipes.create({ id: recipeId, title: "Flat curry", servings: 2 })
    const dinner = randomUUID()
    await as().mealSlots.create({ id: dinner, name: "Dinner" })
    const id = randomUUID()
    await as().mealPlan.create({
      id,
      personal: true,
      date: "2026-12-16",
      recipeId,
      slotId: dinner,
      name: "Flat curry",
    })

    // Moves out: the old household (and its recipe and slots) is deleted.
    const newHome = await makeHousehold("New house")
    await db
      .update(householdMember)
      .set({ householdId: newHome })
      .where(eq(householdMember.userId, mover))
    await db.delete(household).where(eq(household.id, oldHome))

    expect(await entryRow(id)).toMatchObject({
      ownerId: mover,
      recipeId: null,
      slotId: null,
      slotName: "Dinner",
      name: "Flat curry",
    })
    // Still theirs to change.
    await as().mealPlan.update({ id, servings: 3 })
    expect((await entryRow(id))?.servings).toBe(3)
    await db.delete(user).where(eq(user.id, mover))
    await db.delete(household).where(eq(household.id, newHome))
    expect(await entryRow(id)).toBeUndefined()
  })
})
