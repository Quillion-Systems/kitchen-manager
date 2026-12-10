import {
  matchesTags,
  PRODUCTS_QUERY,
  type ProductRow,
  saveProduct,
  TAG_LINKS_QUERY,
  type Tag,
  type TagLinkRow,
  tagsByProduct,
  tagsInUse,
  toggleTag,
  toProductForm,
} from "@kitchen-manager/powersync"
import { usePowerSync, useQuery as usePowerSyncQuery } from "@powersync/react"
import { createFileRoute, Link } from "@tanstack/react-router"
import { type FormEvent, useEffect, useState } from "react"
import { ProductDetailsFields } from "#/components/product-details-fields"
import { ProductUnitsDialog } from "#/components/product-units-dialog"
import { TagChips, TagFilter } from "#/components/tags"
import { useSession } from "#/lib/auth-client"
import { PowerSyncProvider } from "#/lib/powersync/provider"

export const Route = createFileRoute("/products")({ component: Products })

function Products() {
  return (
    <main className="min-h-screen bg-neutral-950 text-neutral-100">
      <div className="mx-auto max-w-2xl px-6 py-16">
        <Link
          to="/"
          className="text-xs uppercase tracking-widest text-neutral-500 hover:text-neutral-300"
        >
          ← Just in Thyme
        </Link>
        <h1 className="mt-4 mb-6 text-2xl font-semibold">Products</h1>
        <ProductsBody />
      </div>
    </main>
  )
}

// PowerSync (wa-sqlite) can't run during SSR, and there's nothing to sync
// until we can mint a token — gate on both `mounted` and `session` before
// mounting the provider, which owns the DB lifecycle. Same pattern as Notes.
function ProductsBody() {
  const { data: session, isPending } = useSession()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  if (isPending || !mounted) return null
  if (!session) {
    return (
      <p className="text-sm text-neutral-400">
        <Link to="/sign-in" className="text-sky-400 hover:underline">
          Sign in
        </Link>{" "}
        to see your household's products.
      </p>
    )
  }

  return (
    <PowerSyncProvider>
      <ProductList />
    </PowerSyncProvider>
  )
}

// Local-first: reads and writes go straight to the on-device SQLite mirror.
// usePowerSyncQuery is live — it re-runs whenever the product table changes,
// whether from a local write or a row synced down from the server. The
// connector uploads local writes to the API in the background.
function ProductList() {
  const db = usePowerSync()
  const [form, setForm] = useState(() => toProductForm())
  const [unitsFor, setUnitsFor] = useState<ProductRow | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [editing, setEditing] = useState<ProductRow | null>(null)
  const { data: products, isLoading } = usePowerSyncQuery<ProductRow>(PRODUCTS_QUERY)
  const { data: links } = usePowerSyncQuery<TagLinkRow>(TAG_LINKS_QUERY)
  // Tag ids to filter by; forgotten when leaving the page.
  const [filter, setFilter] = useState<ReadonlySet<string>>(new Set())

  const tagsOf = tagsByProduct(links)
  const filterTags = tagsInUse(
    links,
    products.map((p) => p.id),
  )
  // A tag can go (deleted, merged) while it's picked; ignore it then.
  const active = new Set([...filter].filter((id) => filterTags.some((t) => t.id === id)))
  const shown = products.filter((p) => matchesTags(tagsOf.get(p.id), active))

  async function add(event: FormEvent) {
    event.preventDefault()
    const problem = await saveProduct(db, form, { id: crypto.randomUUID(), isNew: true })
    setError(problem)
    if (!problem) setForm(toProductForm())
  }

  const remove = (id: string) => db.execute("DELETE FROM product WHERE id = ?", [id])

  return (
    <section>
      <form onSubmit={add} className="mb-4 space-y-2">
        <input
          value={form.name}
          onChange={(event) => {
            setForm({ ...form, name: event.target.value })
            if (error) setError(null)
          }}
          placeholder="Product name…"
          className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-neutral-100 outline-none focus:border-sky-500"
        />
        <ProductDetailsFields form={form} onChange={setForm} />
        {error && (
          <p role="alert" className="text-sm text-red-400">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={!form.name.trim()}
          className="rounded-lg bg-sky-500 px-4 py-2 font-medium text-neutral-950 transition hover:bg-sky-400 disabled:opacity-50"
        >
          Add product
        </button>
      </form>

      {isLoading ? (
        <p className="text-sm text-neutral-500">Loading…</p>
      ) : products.length === 0 ? (
        <p className="text-sm text-neutral-500">No products yet — add your first above.</p>
      ) : (
        <>
          <TagFilter
            tags={filterTags}
            selected={active}
            onToggle={(id) => setFilter(toggleTag(active, id))}
            onClear={() => setFilter(new Set())}
            shown={shown.length}
            total={products.length}
          />
          <ul className="space-y-2">
            {shown.map((p) => (
              <li
                key={p.id}
                className="flex items-center justify-between rounded-lg border border-neutral-800 bg-neutral-900 px-4 py-3"
              >
                <span className="space-y-1">
                  <span className="block text-neutral-100">
                    {p.name}
                    {p.is_non_food ? (
                      <span className="ml-2 text-xs text-neutral-500">Non-food</span>
                    ) : null}
                  </span>
                  <TagChips tags={tagsOf.get(p.id) ?? []} />
                </span>
                <span className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setUnitsFor(p)}
                    aria-label={`Brand and units for ${p.name}`}
                    className="text-sm text-neutral-500 transition hover:text-sky-400"
                  >
                    Units
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing(p)}
                    aria-label={`Edit ${p.name}`}
                    className="text-sm text-neutral-500 transition hover:text-sky-400"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(p.id)}
                    aria-label={`Delete ${p.name}`}
                    className="text-neutral-600 transition hover:text-red-400"
                  >
                    ✕
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      {editing ? (
        <EditModal
          row={editing}
          tags={tagsOf.get(editing.id) ?? []}
          onClose={() => setEditing(null)}
        />
      ) : null}
      {unitsFor ? (
        <ProductUnitsDialog product={unitsFor} onClose={() => setUnitsFor(null)} />
      ) : null}
    </section>
  )
}

function EditModal({ row, tags, onClose }: { row: ProductRow; tags: Tag[]; onClose: () => void }) {
  const db = usePowerSync()
  const [form, setForm] = useState(() =>
    toProductForm(
      row,
      tags.map((t) => t.name),
    ),
  )
  const [error, setError] = useState<string | null>(null)

  async function save(event: FormEvent) {
    event.preventDefault()
    const problem = await saveProduct(db, form, { id: row.id, isNew: false })
    setError(problem)
    if (!problem) onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Edit product"
      // Only a press that starts on the backdrop closes — not a text selection
      // dragged out of an input.
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose()
      }}
    >
      <form
        onSubmit={save}
        className="max-h-full w-full max-w-md space-y-3 overflow-y-auto rounded-lg border border-neutral-700 bg-neutral-900 p-6"
      >
        <h2 className="text-lg font-semibold">Edit {row.name}</h2>
        <label htmlFor="edit-name" className="flex flex-col gap-1 text-xs text-neutral-400">
          Name
          <input
            id="edit-name"
            // biome-ignore lint/a11y/noAutofocus: moves focus into the dialog when it opens
            autoFocus
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 outline-none focus:border-sky-500"
          />
        </label>
        <ProductDetailsFields form={form} onChange={setForm} productId={row.id} nutritionOpen />
        {error && (
          <p role="alert" className="text-sm text-red-400">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-neutral-700 px-4 py-2 text-sm text-neutral-300 hover:border-neutral-500"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-lg bg-sky-500 px-4 py-2 font-medium text-neutral-950 transition hover:bg-sky-400"
          >
            Save
          </button>
        </div>
      </form>
    </div>
  )
}
