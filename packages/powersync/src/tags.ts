import type { AbstractPowerSyncDatabase } from "@powersync/common"

// Product tags ("Soda", "Cheese"), shared by the web and mobile screens:
// tagging products, filtering lists by tag, and renaming, merging and deleting
// tags in Settings.

type Db = Pick<AbstractPowerSyncDatabase, "execute" | "get" | "getAll" | "getOptional">

export const TAG_NAME_MAX = 50

export type Tag = { id: string; name: string }

// Every tag, with how many products have it.
export type TagRow = Tag & { product_count: number }
export const TAGS_QUERY = `
  SELECT t.id, t.name,
    (SELECT count(*) FROM product_tag_link l JOIN product p ON p.id = l.product_id
     WHERE l.tag_id = t.id) AS product_count
  FROM product_tag t
  ORDER BY lower(t.name)`

// Every tagging, for showing and filtering by tags.
export type TagLinkRow = { product_id: string; tag_id: string; name: string }
export const TAG_LINKS_QUERY = `
  SELECT l.product_id, l.tag_id, t.name
  FROM product_tag_link l JOIN product_tag t ON t.id = l.tag_id
  ORDER BY lower(t.name)`

// A product's tags, alphabetical, from TAG_LINKS_QUERY rows.
export function tagsByProduct(links: TagLinkRow[]): Map<string, Tag[]> {
  const byProduct = new Map<string, Tag[]>()
  for (const link of links) {
    byProduct.set(link.product_id, [
      ...(byProduct.get(link.product_id) ?? []),
      { id: link.tag_id, name: link.name },
    ])
  }
  return byProduct
}

// The tags worth offering as filters: those on at least one of these products.
export function tagsInUse(links: TagLinkRow[], productIds: Iterable<string>): Tag[] {
  const wanted = new Set(productIds)
  const seen = new Map<string, Tag>()
  for (const link of links) {
    if (wanted.has(link.product_id)) seen.set(link.tag_id, { id: link.tag_id, name: link.name })
  }
  return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name))
}

// Whether a product passes the filter: no tags picked, or it has any of them.
export function matchesTags(tags: Tag[] | undefined, selected: ReadonlySet<string>): boolean {
  if (selected.size === 0) return true
  return Boolean(tags?.some((tag) => selected.has(tag.id)))
}

// Turns one tag on or off in a filter selection.
export function toggleTag(selected: ReadonlySet<string>, id: string): Set<string> {
  const next = new Set(selected)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  return next
}

// "Showing 4 of 37" once a filter is on.
export const filterCountLabel = (shown: number, total: number) => `Showing ${shown} of ${total}`

// ---------------------------------------------------------------------------
// Tag names

export function tagNameProblem(name: string): string | null {
  if (!name) return "Tag name is required."
  if (name.length > TAG_NAME_MAX) return `Tag names must be ${TAG_NAME_MAX} characters or fewer.`
  return null
}

// Adds a typed name to a list of chosen names, ignoring blanks and case-
// insensitive repeats.
export function addTagName(names: string[], raw: string): string[] {
  const name = raw.trim()
  if (!name || names.some((n) => n.toLowerCase() === name.toLowerCase())) return names
  return [...names, name]
}

// ---------------------------------------------------------------------------
// Tagging a product

// The tag with this name, case-insensitive, creating it if needed.
async function tagIdFor(db: Db, name: string, now: string): Promise<string> {
  const existing = await db.getOptional<{ id: string }>(
    "SELECT id FROM product_tag WHERE lower(name) = lower(?)",
    [name],
  )
  if (existing) return existing.id
  const { id } = await db.get<{ id: string }>("SELECT uuid() AS id")
  await db.execute(
    "INSERT INTO product_tag (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)",
    [id, name, now, now],
  )
  return id
}

// Sets a product's tags to exactly these names, creating any new tags. Call it
// inside the transaction that saves the product. Names are trimmed and
// checked by the caller (see tagNameProblem).
export async function setProductTags(db: Db, productId: string, names: string[]) {
  const now = new Date().toISOString()
  const wanted = new Set<string>()
  for (const name of names) wanted.add(await tagIdFor(db, name, now))
  const current = await db.getAll<{ id: string; tag_id: string }>(
    "SELECT id, tag_id FROM product_tag_link WHERE product_id = ?",
    [productId],
  )
  for (const link of current) {
    if (wanted.has(link.tag_id)) wanted.delete(link.tag_id)
    else await db.execute("DELETE FROM product_tag_link WHERE id = ?", [link.id])
  }
  for (const tagId of wanted) {
    await db.execute(
      "INSERT INTO product_tag_link (id, product_id, tag_id, created_at) VALUES (uuid(), ?, ?, ?)",
      [productId, tagId, now],
    )
  }
}

// ---------------------------------------------------------------------------
// Managing tags (Settings)

export type RenameResult =
  | { problem: null }
  // Refused. `clash` is set when another tag already has the name, so the
  // screen can offer to merge the two.
  | { problem: string; clash?: TagRow }

export async function renameTag(
  db: AbstractPowerSyncDatabase,
  id: string,
  rawName: string,
): Promise<RenameResult> {
  const name = rawName.trim()
  const problem = tagNameProblem(name)
  if (problem) return { problem }
  const clash = await db.getOptional<TagRow>(
    `SELECT t.id, t.name,
       (SELECT count(*) FROM product_tag_link l JOIN product p ON p.id = l.product_id
        WHERE l.tag_id = t.id) AS product_count
     FROM product_tag t WHERE lower(t.name) = lower(?) AND t.id != ?`,
    [name, id],
  )
  if (clash) {
    return {
      problem: `There's already a tag called "${clash.name}". Two tags can't have the same name, so this can't be saved as a rename.`,
      clash,
    }
  }
  await db.execute("UPDATE product_tag SET name = ?, updated_at = ? WHERE id = ?", [
    name,
    new Date().toISOString(),
    id,
  ])
  return { problem: null }
}

// Merges tag `fromId` into `intoId` and names the result `name` (either tag's
// name). Every product with `fromId` gets `intoId` instead; one with both keeps
// one. Can't be undone. The server gets the merge as merged_into_id (see the
// connector), and moves any tagging another device uploads for `fromId` later.
export async function mergeTags(
  db: AbstractPowerSyncDatabase,
  fromId: string,
  intoId: string,
  rawName: string,
): Promise<string | null> {
  const name = rawName.trim()
  const problem = tagNameProblem(name)
  if (problem) return problem
  if (fromId === intoId) return "Choose two different tags."
  const now = new Date().toISOString()
  await db.writeTransaction(async (tx) => {
    const links = await tx.getAll<{ id: string; product_id: string }>(
      "SELECT id, product_id FROM product_tag_link WHERE tag_id = ?",
      [fromId],
    )
    for (const link of links) {
      const both = await tx.getOptional(
        "SELECT id FROM product_tag_link WHERE product_id = ? AND tag_id = ?",
        [link.product_id, intoId],
      )
      if (!both) {
        await tx.execute(
          "INSERT INTO product_tag_link (id, product_id, tag_id, created_at) VALUES (uuid(), ?, ?, ?)",
          [link.product_id, intoId, now],
        )
      }
      await tx.execute("DELETE FROM product_tag_link WHERE id = ?", [link.id])
    }
    await tx.execute("UPDATE product_tag SET merged_into_id = ?, updated_at = ? WHERE id = ?", [
      intoId,
      now,
      fromId,
    ])
    await tx.execute("DELETE FROM product_tag WHERE id = ?", [fromId])
    // After the other tag is gone, so the name is free on the server too.
    await tx.execute("UPDATE product_tag SET name = ?, updated_at = ? WHERE id = ? AND name != ?", [
      name,
      now,
      intoId,
      name,
    ])
  })
  return null
}

// Deletes the tag and takes it off every product.
export async function deleteTag(db: AbstractPowerSyncDatabase, id: string) {
  await db.writeTransaction(async (tx) => {
    await tx.execute("DELETE FROM product_tag_link WHERE tag_id = ?", [id])
    await tx.execute("DELETE FROM product_tag WHERE id = ?", [id])
  })
}
