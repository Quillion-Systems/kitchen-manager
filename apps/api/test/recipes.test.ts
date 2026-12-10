import { randomUUID } from "node:crypto"
import { and, eq, isNull } from "drizzle-orm"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { db } from "../src/db"
import { household, householdMember } from "../src/db/household"
import { recipe, recipeIngredient, recipeStep, recipeTag, recipeTagLink } from "../src/db/recipe"
import { user } from "../src/db/schema"
import { unit } from "../src/db/unit"
import { createCallerFactory } from "../src/trpc/init"
import { appRouter } from "../src/trpc/router"

const createCaller = createCallerFactory(appRouter)
const userId = `user_test_${randomUUID()}`
const otherUserId = `user_test_${randomUUID()}`

async function makeHousehold(id: string, name: string) {
  await db.insert(user).values({ id, name, email: `${id}@justinthymeapp.com` })
  const [h] = await db.insert(household).values({ name }).returning()
  if (!h) throw new Error("failed to create test household")
  await db.insert(householdMember).values({ householdId: h.id, userId: id })
}

let grams = ""

beforeAll(async () => {
  await makeHousehold(userId, "Recipe Kitchen")
  await makeHousehold(otherUserId, "Other Kitchen")
  const [g] = await db
    .select({ id: unit.id })
    .from(unit)
    .where(and(eq(unit.abbreviation, "g"), isNull(unit.productId)))
  if (!g) throw new Error("no gram unit")
  grams = g.id
})

afterAll(async () => {
  await db.delete(user).where(eq(user.id, userId))
  await db.delete(user).where(eq(user.id, otherUserId))
})

const caller = () => createCaller({ db, userId })
const other = () => createCaller({ db, userId: otherUserId })

async function product(name: string) {
  return (await caller().products.create({ id: randomUUID(), name })).id
}

async function ownUnit(productId: string, name: string) {
  const id = randomUUID()
  await caller().productUnits.create({ id, productId, name })
  return id
}

async function newRecipe(
  fields: Partial<Parameters<ReturnType<typeof caller>["recipes"]["create"]>[0]> = {},
) {
  const id = randomUUID()
  await caller().recipes.create({ id, title: "Toast", servings: 2, ...fields })
  return id
}

async function ingredient(id: string) {
  const [row] = await db.select().from(recipeIngredient).where(eq(recipeIngredient.id, id))
  return row
}

async function recipeRow(id: string) {
  const [row] = await db.select().from(recipe).where(eq(recipe.id, id))
  return row
}

describe("recipes", () => {
  it("saves a recipe with ingredients and steps; retries are no-ops", async () => {
    const bread = await product("Sourdough")
    const id = await newRecipe({ title: "  Buttered toast ", description: "" })
    await caller().recipes.create({ id, title: "Buttered toast", servings: 2 })
    const slice = await ownUnit(bread, "slice")
    const lines = [
      { id: randomUUID(), recipeId: id, productId: bread, amount: 2, unitId: slice, position: 0 },
      { id: randomUUID(), recipeId: id, name: "Butter", unitText: "knob", position: 1 },
      { id: randomUUID(), recipeId: id, name: "Salt", note: "to taste", position: 2 },
    ]
    for (const line of lines) {
      await caller().recipes.ingredients.create(line)
      await caller().recipes.ingredients.create(line)
    }
    const step = { id: randomUUID(), recipeId: id, text: "Toast, then butter.", position: 0 }
    await caller().recipes.steps.create(step)
    await caller().recipes.steps.create(step)

    const row = await recipeRow(id)
    expect(row).toMatchObject({ title: "Buttered toast", description: null, createdBy: userId })
    const saved = await db.select().from(recipeIngredient).where(eq(recipeIngredient.recipeId, id))
    expect(saved).toHaveLength(3)
    expect(await db.select().from(recipeStep).where(eq(recipeStep.recipeId, id))).toHaveLength(1)
  })

  it("needs servings unless the recipe makes a product", async () => {
    await expect(newRecipe({ servings: null })).rejects.toMatchObject({ code: "BAD_REQUEST" })
    const dough = await product("Pizza dough")
    const id = await newRecipe({ servings: null, yieldsProductId: dough, yieldAmount: 2 })
    // Taking away the product without adding servings is refused.
    await expect(
      caller().recipes.update({ id, yieldsProductId: null, yieldAmount: null }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" })
    await caller().recipes.update({ id, yieldsProductId: null, yieldAmount: null, servings: 4 })
    expect(await recipeRow(id)).toMatchObject({ servings: 4, yieldsProductId: null })
  })

  it("updates only what's sent; an empty update is a no-op", async () => {
    const id = await newRecipe({ prepMinutes: 5 })
    await caller().recipes.update({ id, cookMinutes: 10 })
    await caller().recipes.update({ id })
    expect(await recipeRow(id)).toMatchObject({ title: "Toast", prepMinutes: 5, cookMinutes: 10 })
  })

  it("takes a product or a name, never both, and one kind of unit", async () => {
    const id = await newRecipe()
    const milk = await product("Milk")
    const add = (fields: object) =>
      caller().recipes.ingredients.create({ id: randomUUID(), recipeId: id, ...fields })
    await expect(add({ productId: milk, name: "Milk" })).rejects.toMatchObject({
      code: "BAD_REQUEST",
    })
    await expect(add({ amount: 1 })).rejects.toMatchObject({ code: "BAD_REQUEST" })
    await expect(add({ name: "Water", unitId: grams, unitText: "cup" })).rejects.toMatchObject({
      code: "BAD_REQUEST",
    })
    await add({ name: "Water", amount: 200, unitId: grams })

    // Switching a line from a name to a product.
    const lineId = randomUUID()
    await caller().recipes.ingredients.create({ id: lineId, recipeId: id, name: "Milk" })
    await caller().recipes.ingredients.update({ id: lineId, productId: milk, name: null })
    expect(await ingredient(lineId)).toMatchObject({ productId: milk, name: null })
  })

  it("only uses a product's own unit with that product", async () => {
    const id = await newRecipe()
    const bread = await product("Rye bread")
    const cheese = await product("Cheddar")
    const slice = await ownUnit(bread, "slice")
    await expect(
      caller().recipes.ingredients.create({
        id: randomUUID(),
        recipeId: id,
        productId: cheese,
        amount: 1,
        unitId: slice,
      }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" })
    await expect(
      caller().recipes.ingredients.create({
        id: randomUUID(),
        recipeId: id,
        name: "Bread",
        unitId: slice,
      }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" })
    // The database refuses it too.
    await expect(
      db.insert(recipeIngredient).values({
        householdId: (await recipeHousehold(id)) as string,
        recipeId: id,
        productId: cheese,
        unitId: slice,
      }),
    ).rejects.toThrow()
    await caller().recipes.ingredients.create({
      id: randomUUID(),
      recipeId: id,
      productId: bread,
      amount: 1,
      unitId: slice,
    })
  })

  it("turns a deleted product's ingredients into names and drops it as a yield", async () => {
    const sauce = await product("Bolognese")
    const jar = await ownUnit(sauce, "jar")
    const makes = await newRecipe({
      title: "Bolognese",
      servings: null,
      yieldsProductId: sauce,
      yieldAmount: 2,
      yieldUnitId: jar,
    })
    const uses = await newRecipe({ title: "Lasagne" })
    const lineId = randomUUID()
    await caller().recipes.ingredients.create({
      id: lineId,
      recipeId: uses,
      productId: sauce,
      amount: 1,
      unitId: jar,
    })

    await caller().products.softDelete({ id: sauce })

    expect(await ingredient(lineId)).toMatchObject({
      productId: null,
      name: "Bolognese",
      unitId: null,
      unitText: "jar",
      amount: 1,
    })
    expect(await recipeRow(makes)).toMatchObject({
      yieldsProductId: null,
      yieldAmount: null,
      yieldUnitId: null,
      servings: 1,
    })

    // A device that linked it offline, after the delete, gets the same.
    const lateId = randomUUID()
    await caller().recipes.ingredients.create({
      id: lateId,
      recipeId: uses,
      productId: sauce,
      amount: 3,
      unitId: jar,
    })
    expect(await ingredient(lateId)).toMatchObject({
      productId: null,
      name: "Bolognese",
      unitText: "jar",
    })
    await caller().recipes.update({ id: makes, yieldsProductId: sauce })
    expect(await recipeRow(makes)).toMatchObject({ yieldsProductId: null, servings: 1 })
  })

  it("keeps a deleted product unit's name as text", async () => {
    const bread = await product("Bagels")
    const half = await ownUnit(bread, "half")
    const id = await newRecipe({ yieldsProductId: bread, yieldAmount: 4, yieldUnitId: half })
    const lineId = randomUUID()
    await caller().recipes.ingredients.create({
      id: lineId,
      recipeId: id,
      productId: bread,
      amount: 1,
      unitId: half,
    })
    await caller().productUnits.delete({ id: half })
    expect(await ingredient(lineId)).toMatchObject({ unitId: null, unitText: "half", amount: 1 })
    expect(await recipeRow(id)).toMatchObject({ yieldUnitId: null, yieldAmount: 4 })
  })

  it("soft-deletes a recipe; late edits to its rows still upload", async () => {
    const id = await newRecipe()
    await caller().recipes.delete({ id })
    await caller().recipes.delete({ id })
    expect((await recipeRow(id))?.deletedAt).not.toBeNull()
    const stepId = randomUUID()
    await caller().recipes.steps.create({ id: stepId, recipeId: id, text: "Late step" })
    await caller().recipes.steps.update({ id: stepId, text: "Later step" })
  })

  it("keeps households apart", async () => {
    const id = await newRecipe()
    await expect(other().recipes.update({ id, title: "Mine now" })).rejects.toMatchObject({
      code: "NOT_FOUND",
    })
    await expect(
      other().recipes.ingredients.create({ id: randomUUID(), recipeId: id, name: "Salt" }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" })
    // Retrying someone else's recipe id doesn't overwrite it.
    await expect(other().recipes.create({ id, title: "Mine now", servings: 1 })).rejects.toThrow()
    expect((await recipeRow(id))?.title).toBe("Toast")
    const otherProduct = (await other().products.create({ id: randomUUID(), name: "Theirs" })).id
    await expect(
      caller().recipes.ingredients.create({
        id: randomUUID(),
        recipeId: id,
        productId: otherProduct,
      }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" })
  })

  it("tags recipes, following merges", async () => {
    const id = await newRecipe()
    const dinner = randomUUID()
    const supper = randomUUID()
    await caller().recipeTags.create({ id: dinner, name: "Dinner" })
    await caller().recipeTags.create({ id: supper, name: "Supper" })
    await caller().recipeTags.merge({ id: supper, intoId: dinner })
    await caller().recipeTags.link({ id: randomUUID(), recipeId: id, tagId: supper })
    const links = await db
      .select({ name: recipeTag.name })
      .from(recipeTagLink)
      .innerJoin(recipeTag, eq(recipeTag.id, recipeTagLink.tagId))
      .where(eq(recipeTagLink.recipeId, id))
    expect(links.map((l) => l.name)).toEqual(["Dinner"])
  })
})

async function recipeHousehold(id: string) {
  return (await recipeRow(id))?.householdId
}
