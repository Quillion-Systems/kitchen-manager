import type { AbstractPowerSyncDatabase } from "@powersync/common"

// Tags for products ("Soda", "Cheese") and for recipes ("Dinner", "Vegan"),
// shared by the web and mobile screens: tagging, filtering lists by tag, and
// renaming, merging and deleting tags in Settings. The two kinds live in
// separate tables with the same shape; `kind` picks which.

type Db = Pick<AbstractPowerSyncDatabase, "execute" | "get" | "getAll" | "getOptional">

export type TagKind = "product" | "recipe"

const TABLES = {
  product: { tag: "product_tag", link: "product_tag_link", item: "product", fk: "product_id" },
  recipe: { tag: "recipe_tag", link: "recipe_tag_link", item: "recipe", fk: "recipe_id" },
} as const

export const TAG_NAME_MAX = 50

export type Tag = { id: string; name: string }

// How many live products (or recipes) have tag `t`.
const useCount = (kind: TagKind) => {
  const { link, item, fk } = TABLES[kind]
  return `(SELECT count(*) FROM ${link} l JOIN ${item} x ON x.id = l.${fk} WHERE l.tag_id = t.id)`
}

// Every tag, with how many products (or recipes) have it.
export type TagRow = Tag & { use_count: number }
const tagsQuery = (kind: TagKind) => `
  SELECT t.id, t.name, ${useCount(kind)} AS use_count
  FROM ${TABLES[kind].tag} t
  ORDER BY lower(t.name)`
export const TAGS_QUERY = tagsQuery("product")
export const RECIPE_TAGS_QUERY = tagsQuery("recipe")

// Every tagging, for showing and filtering by tags. `item_id` is the product
// (or recipe).
export type TagLinkRow = { item_id: string; tag_id: string; name: string }
const tagLinksQuery = (kind: TagKind) => `
  SELECT l.${TABLES[kind].fk} AS item_id, l.tag_id, t.name
  FROM ${TABLES[kind].link} l JOIN ${TABLES[kind].tag} t ON t.id = l.tag_id
  ORDER BY lower(t.name)`
export const TAG_LINKS_QUERY = tagLinksQuery("product")
export const RECIPE_TAG_LINKS_QUERY = tagLinksQuery("recipe")

// Each product's (or recipe's) tags, alphabetical, from tag link rows.
export function tagsByItem(links: TagLinkRow[]): Map<string, Tag[]> {
  const byItem = new Map<string, Tag[]>()
  for (const link of links) {
    byItem.set(link.item_id, [
      ...(byItem.get(link.item_id) ?? []),
      { id: link.tag_id, name: link.name },
    ])
  }
  return byItem
}

// The tags worth offering as filters: those on at least one of these items.
export function tagsInUse(links: TagLinkRow[], itemIds: Iterable<string>): Tag[] {
  const wanted = new Set(itemIds)
  const seen = new Map<string, Tag>()
  for (const link of links) {
    if (wanted.has(link.item_id)) seen.set(link.tag_id, { id: link.tag_id, name: link.name })
  }
  return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name))
}

// Whether an item passes the filter: no tags picked, or it has any of them.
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
// Tagging a product or recipe

// The tag with this name, case-insensitive, creating it if needed.
async function tagIdFor(db: Db, kind: TagKind, name: string, now: string): Promise<string> {
  const { tag } = TABLES[kind]
  const existing = await db.getOptional<{ id: string }>(
    `SELECT id FROM ${tag} WHERE lower(name) = lower(?)`,
    [name],
  )
  if (existing) return existing.id
  const { id } = await db.get<{ id: string }>("SELECT uuid() AS id")
  await db.execute(`INSERT INTO ${tag} (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)`, [
    id,
    name,
    now,
    now,
  ])
  return id
}

// Sets an item's tags to exactly these names, creating any new tags. Call it
// inside the transaction that saves the item. Names are trimmed and checked by
// the caller (see tagNameProblem).
export async function setTags(db: Db, kind: TagKind, itemId: string, names: string[]) {
  const { link, fk } = TABLES[kind]
  const now = new Date().toISOString()
  const wanted = new Set<string>()
  for (const name of names) wanted.add(await tagIdFor(db, kind, name, now))
  const current = await db.getAll<{ id: string; tag_id: string }>(
    `SELECT id, tag_id FROM ${link} WHERE ${fk} = ?`,
    [itemId],
  )
  for (const row of current) {
    if (wanted.has(row.tag_id)) wanted.delete(row.tag_id)
    else await db.execute(`DELETE FROM ${link} WHERE id = ?`, [row.id])
  }
  for (const tagId of wanted) {
    await db.execute(
      `INSERT INTO ${link} (id, ${fk}, tag_id, created_at) VALUES (uuid(), ?, ?, ?)`,
      [itemId, tagId, now],
    )
  }
}

export const setProductTags = (db: Db, productId: string, names: string[]) =>
  setTags(db, "product", productId, names)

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
  kind: TagKind = "product",
): Promise<RenameResult> {
  const name = rawName.trim()
  const problem = tagNameProblem(name)
  if (problem) return { problem }
  const clash = await db.getOptional<TagRow>(
    `SELECT t.id, t.name, ${useCount(kind)} AS use_count
     FROM ${TABLES[kind].tag} t WHERE lower(t.name) = lower(?) AND t.id != ?`,
    [name, id],
  )
  if (clash) {
    return {
      problem: `There's already a tag called "${clash.name}". Two tags can't have the same name, so this can't be saved as a rename.`,
      clash,
    }
  }
  await db.execute(`UPDATE ${TABLES[kind].tag} SET name = ?, updated_at = ? WHERE id = ?`, [
    name,
    new Date().toISOString(),
    id,
  ])
  return { problem: null }
}

// Merges tag `fromId` into `intoId` and names the result `name` (either tag's
// name). Every product (or recipe) with `fromId` gets `intoId` instead; one
// with both keeps one. Can't be undone. The server gets the merge as merged_into_id (see the
// connector), and moves any tagging another device uploads for `fromId` later.
export async function mergeTags(
  db: AbstractPowerSyncDatabase,
  fromId: string,
  intoId: string,
  rawName: string,
  kind: TagKind = "product",
): Promise<string | null> {
  const { tag, link, fk } = TABLES[kind]
  const name = rawName.trim()
  const problem = tagNameProblem(name)
  if (problem) return problem
  if (fromId === intoId) return "Choose two different tags."
  const now = new Date().toISOString()
  await db.writeTransaction(async (tx) => {
    const links = await tx.getAll<{ id: string; item_id: string }>(
      `SELECT id, ${fk} AS item_id FROM ${link} WHERE tag_id = ?`,
      [fromId],
    )
    for (const row of links) {
      const both = await tx.getOptional(`SELECT id FROM ${link} WHERE ${fk} = ? AND tag_id = ?`, [
        row.item_id,
        intoId,
      ])
      if (!both) {
        await tx.execute(
          `INSERT INTO ${link} (id, ${fk}, tag_id, created_at) VALUES (uuid(), ?, ?, ?)`,
          [row.item_id, intoId, now],
        )
      }
      await tx.execute(`DELETE FROM ${link} WHERE id = ?`, [row.id])
    }
    await tx.execute(`UPDATE ${tag} SET merged_into_id = ?, updated_at = ? WHERE id = ?`, [
      intoId,
      now,
      fromId,
    ])
    await tx.execute(`DELETE FROM ${tag} WHERE id = ?`, [fromId])
    // After the other tag is gone, so the name is free on the server too.
    await tx.execute(`UPDATE ${tag} SET name = ?, updated_at = ? WHERE id = ? AND name != ?`, [
      name,
      now,
      intoId,
      name,
    ])
  })
  return null
}

// Deletes the tag and takes it off every product (or recipe).
export async function deleteTag(
  db: AbstractPowerSyncDatabase,
  id: string,
  kind: TagKind = "product",
) {
  await db.writeTransaction(async (tx) => {
    await tx.execute(`DELETE FROM ${TABLES[kind].link} WHERE tag_id = ?`, [id])
    await tx.execute(`DELETE FROM ${TABLES[kind].tag} WHERE id = ?`, [id])
  })
}
