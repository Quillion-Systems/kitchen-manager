import { randomUUID } from "node:crypto"
import { eq } from "drizzle-orm"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { db } from "../src/db"
import { household, householdMember } from "../src/db/household"
import { productTag, productTagLink } from "../src/db/product-tag"
import { user } from "../src/db/schema"
import { createCallerFactory } from "../src/trpc/init"
import { appRouter } from "../src/trpc/router"

const createCaller = createCallerFactory(appRouter)
const userId = `user_test_${randomUUID()}`

beforeAll(async () => {
  await db
    .insert(user)
    .values({ id: userId, name: "Tags Test", email: `${userId}@justinthymeapp.com` })
  const [h] = await db.insert(household).values({ name: "Tag Kitchen" }).returning()
  if (!h) throw new Error("failed to create test household")
  await db.insert(householdMember).values({ householdId: h.id, userId })
})

afterAll(async () => {
  await db.delete(user).where(eq(user.id, userId))
})

const caller = () => createCaller({ db, userId })

async function tagsOf(productId: string) {
  const rows = await db
    .select({ name: productTag.name })
    .from(productTagLink)
    .innerJoin(productTag, eq(productTag.id, productTagLink.tagId))
    .where(eq(productTagLink.productId, productId))
  return rows.map((r) => r.name).sort()
}

async function product(name: string) {
  return (await caller().products.create({ id: randomUUID(), name })).id
}

async function tag(name: string) {
  const id = randomUUID()
  await caller().productTags.create({ id, name })
  return id
}

const link = (productId: string, tagId: string) =>
  caller().productTags.link({ id: randomUUID(), productId, tagId })

describe("product tags", () => {
  it("tags and untags a product; retries are no-ops", async () => {
    const cola = await product("Cola")
    const soda = await tag("Fizzy")
    const linkId = randomUUID()
    await caller().productTags.link({ id: linkId, productId: cola, tagId: soda })
    await caller().productTags.link({ id: linkId, productId: cola, tagId: soda })
    await link(cola, soda) // same pair, new id
    expect(await tagsOf(cola)).toEqual(["Fizzy"])
    await caller().productTags.unlink({ id: linkId })
    await caller().productTags.unlink({ id: linkId })
    expect(await tagsOf(cola)).toEqual([])
  })

  it("refuses renaming onto another tag's name, ignoring case", async () => {
    await tag("Pop")
    const other = await tag("Pops")
    await expect(caller().productTags.rename({ id: other, name: "pop" })).rejects.toMatchObject({
      code: "CONFLICT",
    })
  })

  it("a tag created offline with a taken name lands on the existing tag", async () => {
    const existing = await tag("Cheese board")
    const offline = await tag("cheese BOARD")
    const brie = await product("Brie")
    await link(brie, offline)
    expect(await tagsOf(brie)).toEqual(["Cheese board"])
    const [row] = await db.select().from(productTag).where(eq(productTag.id, offline))
    expect(row?.mergedIntoId).toBe(existing)
  })

  it("merges: products move over, one tag each, and late taggings follow", async () => {
    const pop = await tag("Soft drinks")
    const soda = await tag("Sodas")
    const a = await product("Ginger ale")
    const b = await product("Root beer")
    await link(a, pop)
    await link(b, pop)
    await link(b, soda)
    await caller().productTags.merge({ id: pop, intoId: soda })
    await caller().productTags.merge({ id: pop, intoId: soda }) // retry
    await caller().productTags.delete({ id: pop }) // the delete that follows a merge
    expect(await tagsOf(a)).toEqual(["Sodas"])
    expect(await tagsOf(b)).toEqual(["Sodas"])

    // Another device, offline during the merge, tags something with the old tag.
    const c = await product("Cream soda")
    await link(c, pop)
    expect(await tagsOf(c)).toEqual(["Sodas"])

    // The merged name is free again, so the kept tag can take it.
    await caller().productTags.rename({ id: soda, name: "Soft drinks" })
    expect(await tagsOf(a)).toEqual(["Soft drinks"])
  })

  it("delete untags everything, and later taggings of it are skipped", async () => {
    const t = await tag("Leftovers")
    const p = await product("Chili")
    await link(p, t)
    await caller().productTags.delete({ id: t })
    expect(await tagsOf(p)).toEqual([])
    await link(p, t)
    expect(await tagsOf(p)).toEqual([])
  })

  it("can't touch another household's tags or products", async () => {
    const otherUser = `user_test_${randomUUID()}`
    await db
      .insert(user)
      .values({ id: otherUser, name: "Other", email: `${otherUser}@justinthymeapp.com` })
    const [h] = await db.insert(household).values({ name: "Other Kitchen" }).returning()
    if (!h) throw new Error("no household")
    await db.insert(householdMember).values({ householdId: h.id, userId: otherUser })
    const other = createCaller({ db, userId: otherUser })
    try {
      const mine = await tag("Private")
      const p = await product("Secret sauce")
      await other.productTags.link({ id: randomUUID(), productId: p, tagId: mine })
      expect(await tagsOf(p)).toEqual([])
      await expect(other.productTags.rename({ id: mine, name: "Mine now" })).rejects.toMatchObject({
        code: "NOT_FOUND",
      })
      await other.productTags.delete({ id: mine })
      const [row] = await db.select().from(productTag).where(eq(productTag.id, mine))
      expect(row?.deletedAt).toBeNull()
    } finally {
      await db.delete(user).where(eq(user.id, otherUser))
    }
  })
})
