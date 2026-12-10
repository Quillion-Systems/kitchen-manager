import {
  AMOUNT_EVENTS_QUERY,
  type AmountEvent,
  type AmountLeft,
  deleteInventory,
  formatPrice,
  freshnessLabel,
  GRAPH_CONVERSIONS_QUERY,
  GRAPH_UNITS_QUERY,
  type GraphConversion,
  type GraphUnit,
  HOUSEHOLD_QUERY,
  type HouseholdRow,
  INVENTORY_LIST_QUERY,
  type InventoryForm,
  type InventoryListRow,
  LOCATIONS_QUERY,
  type LocationRow,
  lastDetailsForProduct,
  makeConverter,
  markOpened,
  matchesTags,
  openedLabel,
  saveInventory,
  sortInventory,
  TAG_LINKS_QUERY,
  type TagLinkRow,
  tagsByProduct,
  tagsInUse,
  toggleTag,
  toInventoryForm,
  UNITS_FOR_PRODUCT_QUERY,
  uncountedLabel,
  withAmountLeft,
} from "@kitchen-manager/powersync"
import { usePowerSync, useQuery as usePowerSyncQuery } from "@powersync/react"
import { createFileRoute, Link } from "@tanstack/react-router"
import { type FormEvent, useEffect, useState } from "react"
import { BarcodeScanDialog } from "#/components/barcode-scan-dialog"
import { amountText, HistoryDialog, UseDialog } from "#/components/inventory-history"
import { ProductUnitsDialog } from "#/components/product-units-dialog"
import { TagFilter } from "#/components/tags"
import { useSession } from "#/lib/auth-client"
import { PowerSyncProvider } from "#/lib/powersync/provider"

export const Route = createFileRoute("/inventory")({ component: Inventory })

function Inventory() {
  return (
    <main className="min-h-screen bg-neutral-950 text-neutral-100">
      <div className="mx-auto max-w-5xl px-6 py-16">
        <Link
          to="/"
          className="text-xs uppercase tracking-widest text-neutral-500 hover:text-neutral-300"
        >
          ← Just in Thyme
        </Link>
        <h1 className="mt-4 mb-6 text-2xl font-semibold">Inventory</h1>
        <InventoryBody />
      </div>
    </main>
  )
}

// PowerSync (wa-sqlite) can't run during SSR, and there's nothing to sync
// until we can mint a token — gate on both `mounted` and `session` before
// mounting the provider, which owns the DB lifecycle. Same pattern as products.
function InventoryBody() {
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
        to see your household's inventory.
      </p>
    )
  }

  return (
    <PowerSyncProvider>
      <InventoryList userId={session.user.id} />
    </PowerSyncProvider>
  )
}

type ProductRow = { id: string; name: string }
type UnitRow = { id: string; abbreviation: string; category: string }
type Db = ReturnType<typeof usePowerSync>

const inputClass =
  "w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-neutral-100 outline-none focus:border-sky-500"

// What a row's dialogs need: the item, and its amount left.
type Listed = { row: InventoryListRow; amount: AmountLeft }

function InventoryList({ userId }: { userId: string }) {
  const db = usePowerSync()
  const [editing, setEditing] = useState<InventoryListRow | null>(null)
  // Dialogs by item id, so they follow the item's live amount left.
  const [using, setUsing] = useState<string | null>(null)
  const [historyOf, setHistoryOf] = useState<string | null>(null)
  const [conversionsFor, setConversionsFor] = useState<{ id: string; name: string } | null>(null)
  const [showFinished, setShowFinished] = useState(false)

  const { data: products } = usePowerSyncQuery<ProductRow>(
    "SELECT id, name FROM product ORDER BY lower(name)",
  )
  const { data: graphUnits } = usePowerSyncQuery<GraphUnit>(GRAPH_UNITS_QUERY)
  const { data: graphConversions } = usePowerSyncQuery<GraphConversion>(GRAPH_CONVERSIONS_QUERY)
  const { data: events } = usePowerSyncQuery<AmountEvent>(AMOUNT_EVENTS_QUERY)
  const { data: locations } = usePowerSyncQuery<LocationRow>(LOCATIONS_QUERY)
  const { data: households } = usePowerSyncQuery<HouseholdRow>(HOUSEHOLD_QUERY)
  const currency = households[0]?.currency ?? null
  const { data: unsorted, isLoading } = usePowerSyncQuery<InventoryListRow>(INVENTORY_LIST_QUERY)
  const listed = withAmountLeft(sortInventory(unsorted), events, graphUnits, graphConversions)
  // Filtering by the product's tags; forgotten when leaving the page.
  const { data: links } = usePowerSyncQuery<TagLinkRow>(TAG_LINKS_QUERY)
  const [filter, setFilter] = useState<ReadonlySet<string>>(new Set())
  const tagsOf = tagsByProduct(links)
  const filterTags = tagsInUse(
    links,
    listed.map((item) => item.row.product_id),
  )
  // A tag can go (deleted, merged) while it's picked; ignore it then.
  const active = new Set([...filter].filter((id) => filterTags.some((t) => t.id === id)))
  const matches = (item: Listed) => matchesTags(tagsOf.get(item.row.product_id), active)
  // Used up: off the main list, history kept.
  const unfinishedCount = listed.filter((item) => !item.amount.finished).length
  const current = listed.filter((item) => !item.amount.finished && matches(item))
  const finished = listed.filter((item) => item.amount.finished && matches(item))

  const options = { locations, currency }
  const converterFor = (productId: string) => makeConverter(graphUnits, graphConversions, productId)
  const find = (id: string | null) => listed.find((item) => item.row.id === id)
  const usingItem = find(using)
  const historyItem = find(historyOf)
  const addConversion = (row: InventoryListRow) =>
    setConversionsFor({ id: row.product_id, name: row.product_name ?? "—" })

  const renderRow = ({ row, amount }: Listed) => {
    const opened = openedLabel(row)
    const name = row.product_name ?? "row"
    const warning = uncountedLabel(amount.uncounted)
    return (
      <li
        key={row.id}
        className="flex items-start justify-between gap-4 rounded-lg border border-neutral-800 bg-neutral-900 px-4 py-3"
      >
        <div className="flex-1 space-y-0.5">
          <div className="text-neutral-100">
            <span className="font-medium">{row.product_name ?? "—"}</span>
            <span className="text-neutral-400"> · </span>
            <span data-testid="row-amount">
              {amount.finished
                ? "Used up"
                : amountText(amount.left, row, converterFor(row.product_id).inStandardUnit)}
            </span>
            {row.location_name ? (
              <span className="ml-2 rounded border border-neutral-700 px-1.5 py-0.5 text-xs text-neutral-400">
                {row.location_name}
              </span>
            ) : null}
          </div>
          <div className="text-xs text-neutral-400">
            {[freshnessLabel(row), opened, row.price ? formatPrice(row.price, currency) : null]
              .filter(Boolean)
              .join(" · ")}
          </div>
          {warning ? (
            <div className="text-xs text-amber-300">
              {warning}{" "}
              <button
                type="button"
                onClick={() => addConversion(row)}
                className="text-sky-400 hover:underline"
              >
                Add a conversion
              </button>
            </div>
          ) : null}
          {row.notes ? <div className="text-xs text-neutral-500">{row.notes}</div> : null}
        </div>
        <span className="flex items-center gap-3 text-sm">
          {amount.finished ? null : (
            <button
              type="button"
              onClick={() => setUsing(row.id)}
              aria-label={`Use ${name}`}
              className="font-medium text-sky-400 transition hover:text-sky-300"
            >
              Use
            </button>
          )}
          {opened || amount.finished ? null : (
            <button
              type="button"
              onClick={() => markOpened(db, row.id)}
              aria-label={`Mark ${name} opened`}
              className="text-neutral-500 transition hover:text-sky-400"
            >
              Mark opened
            </button>
          )}
          <button
            type="button"
            onClick={() => setHistoryOf(row.id)}
            aria-label={`History of ${name}`}
            className="text-neutral-500 transition hover:text-sky-400"
          >
            History
          </button>
          <button
            type="button"
            onClick={() => setEditing(row)}
            aria-label={`Edit ${name}`}
            className="text-neutral-500 transition hover:text-sky-400"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={() => deleteInventory(db, row.id)}
            aria-label={`Delete ${name}`}
            title="Delete (for items added by mistake)"
            className="text-neutral-600 transition hover:text-red-400"
          >
            ✕
          </button>
        </span>
      </li>
    )
  }

  return (
    <section className="space-y-6">
      <AddForm db={db} userId={userId} products={products} {...options} />

      <TagFilter
        tags={filterTags}
        selected={active}
        onToggle={(id) => setFilter(toggleTag(active, id))}
        onClear={() => setFilter(new Set())}
        shown={current.length}
        total={unfinishedCount}
      />

      {isLoading ? (
        <p className="text-sm text-neutral-500">Loading…</p>
      ) : products.length === 0 ? (
        <p className="text-sm text-neutral-500">
          Add a{" "}
          <Link to="/products" className="text-sky-400 hover:underline">
            product
          </Link>{" "}
          first, then come back to log inventory for it.
        </p>
      ) : current.length === 0 ? (
        <p className="text-sm text-neutral-500">
          {active.size > 0
            ? "Nothing with these tags."
            : finished.length
              ? "Everything's used up."
              : "No inventory yet — add your first above."}
        </p>
      ) : (
        <ul className="space-y-2">{current.map(renderRow)}</ul>
      )}

      {finished.length > 0 ? (
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => setShowFinished((v) => !v)}
            className="text-sm text-neutral-500 hover:text-neutral-300"
          >
            {showFinished ? "Hide" : "Show"} used up ({finished.length})
          </button>
          {showFinished ? (
            <ul className="space-y-2 opacity-70">{finished.map(renderRow)}</ul>
          ) : null}
        </div>
      ) : null}

      {editing ? (
        <EditModal db={db} row={editing} {...options} onClose={() => setEditing(null)} />
      ) : null}
      {usingItem ? (
        <UseDialog
          row={usingItem.row}
          convert={converterFor(usingItem.row.product_id).convert}
          onAddConversion={() => addConversion(usingItem.row)}
          onClose={() => setUsing(null)}
        />
      ) : null}
      {historyItem ? (
        <HistoryDialog
          row={historyItem.row}
          amount={historyItem.amount}
          currency={currency}
          convert={converterFor(historyItem.row.product_id).convert}
          inStandardUnit={converterFor(historyItem.row.product_id).inStandardUnit}
          onAddConversion={() => addConversion(historyItem.row)}
          onClose={() => setHistoryOf(null)}
        />
      ) : null}
      {/* Last, so it stacks above the dialog that opened it. */}
      {conversionsFor ? (
        <ProductUnitsDialog product={conversionsFor} onClose={() => setConversionsFor(null)} />
      ) : null}
    </section>
  )
}

type FieldOptions = { locations: LocationRow[]; currency: string | null }

// Everything but the product picker, shared by the add form and the edit dialog.
function InventoryFields({
  idPrefix,
  form,
  onChange,
  locations,
  currency,
}: FieldOptions & {
  idPrefix: string
  form: InventoryForm
  onChange: (form: InventoryForm) => void
}) {
  const set = (patch: Partial<InventoryForm>) => onChange({ ...form, ...patch })
  // The product's named units, then the standard ones.
  const { data: units } = usePowerSyncQuery<UnitRow>(UNITS_FOR_PRODUCT_QUERY, [form.productId])

  // After switching product, a named unit of the old one no longer applies.
  useEffect(() => {
    if (units.length > 0 && !units.some((u) => u.id === form.unitId)) {
      const fallback = units.find((u) => u.category !== "product") ?? units[0]
      if (fallback) onChange({ ...form, unitId: fallback.id })
    }
  }, [units, form, onChange])
  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Labeled label="Amount bought" htmlFor={`${idPrefix}-qty`}>
          <input
            id={`${idPrefix}-qty`}
            inputMode="decimal"
            value={form.qty}
            onChange={(e) => set({ qty: e.target.value })}
            placeholder="0"
            className={inputClass}
          />
        </Labeled>
        <Labeled label="Unit" htmlFor={`${idPrefix}-unit`}>
          <select
            id={`${idPrefix}-unit`}
            value={form.unitId}
            onChange={(e) => set({ unitId: e.target.value })}
            className={inputClass}
          >
            {units.length === 0 ? <option value="">—</option> : null}
            {units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.category === "product" ? u.abbreviation : `${u.abbreviation} · ${u.category}`}
              </option>
            ))}
          </select>
        </Labeled>
        <Labeled label="Location" htmlFor={`${idPrefix}-location`}>
          <select
            id={`${idPrefix}-location`}
            value={form.locationId}
            onChange={(e) => set({ locationId: e.target.value })}
            className={inputClass}
          >
            <option value="">No location</option>
            {locations.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </Labeled>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Labeled label="Purchased" htmlFor={`${idPrefix}-purchased`}>
          <input
            id={`${idPrefix}-purchased`}
            type="date"
            required
            value={form.purchasedAt}
            onChange={(e) => set({ purchasedAt: e.target.value })}
            className={inputClass}
          />
        </Labeled>
        <Labeled label="Expires (printed date, optional)" htmlFor={`${idPrefix}-expires`}>
          <input
            id={`${idPrefix}-expires`}
            type="date"
            value={form.expiresAt}
            onChange={(e) => set({ expiresAt: e.target.value })}
            className={inputClass}
          />
        </Labeled>
        <Labeled label={`Price${currency ? ` (${currency})` : ""}`} htmlFor={`${idPrefix}-price`}>
          <input
            id={`${idPrefix}-price`}
            inputMode="decimal"
            value={form.price}
            onChange={(e) => set({ price: e.target.value })}
            placeholder="(optional)"
            className={inputClass}
          />
        </Labeled>
      </div>
      <label className="flex w-fit items-center gap-2 text-sm text-neutral-300">
        <input
          type="checkbox"
          checked={form.opened}
          onChange={(e) => set({ opened: e.target.checked })}
          className="size-4 accent-sky-500"
        />
        Opened (starts the "once opened" clock — tick for produce)
      </label>
      <Labeled label="Notes" htmlFor={`${idPrefix}-notes`}>
        <textarea
          id={`${idPrefix}-notes`}
          value={form.notes}
          onChange={(e) => set({ notes: e.target.value })}
          rows={2}
          placeholder="(optional)"
          className={inputClass}
        />
      </Labeled>
    </>
  )
}

function AddForm({
  db,
  userId,
  products,
  ...options
}: FieldOptions & { db: Db; userId: string; products: ProductRow[] }) {
  const [form, setForm] = useState(() => toInventoryForm())
  const [error, setError] = useState<string | null>(null)
  const [scannerOpen, setScannerOpen] = useState(false)

  // Default to the first available product + unit the first time the picker
  // has data, so a fresh user doesn't see an empty select.
  useEffect(() => {
    if (!form.productId && products[0]) chooseProduct(products[0].id)
  })

  // Picking a product prefills location and "opened" from the last time it was added.
  function chooseProduct(productId: string) {
    setForm((f) => ({ ...f, productId }))
    void lastDetailsForProduct(db, productId).then((last) => {
      setForm((f) =>
        f.productId === productId
          ? { ...f, locationId: last?.locationId ?? "", opened: last?.opened ?? false }
          : f,
      )
    })
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    const problem = await saveInventory(db, form, { isNew: true, id: crypto.randomUUID(), userId })
    setError(problem)
    if (problem) return
    // Keep product, unit, location and opened so logging several in a row is fast.
    setForm((f) => ({
      ...toInventoryForm(),
      productId: f.productId,
      unitId: f.unitId,
      locationId: f.locationId,
      opened: f.opened,
    }))
  }

  return (
    <>
      <form
        onSubmit={submit}
        className="space-y-3 rounded-lg border border-neutral-800 bg-neutral-900 p-4"
      >
        <Labeled label="Product" htmlFor="add-product">
          <div className="flex gap-2">
            <select
              id="add-product"
              value={form.productId}
              onChange={(e) => chooseProduct(e.target.value)}
              className={inputClass}
            >
              {products.length === 0 ? <option value="">—</option> : null}
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setScannerOpen(true)}
              aria-label="Scan a barcode"
              title="Scan a barcode"
              className="shrink-0 rounded-lg border border-neutral-700 px-3 text-neutral-300 transition hover:border-sky-500 hover:text-sky-400"
            >
              Scan
            </button>
          </div>
        </Labeled>
        <InventoryFields idPrefix="add" form={form} onChange={setForm} {...options} />
        {error ? (
          <p role="alert" className="text-sm text-red-400">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={!form.productId || !form.qty}
          className="rounded-lg bg-sky-500 px-4 py-2 font-medium text-neutral-950 transition hover:bg-sky-400 disabled:opacity-50"
        >
          Add inventory
        </button>
      </form>
      {/* Scanner dialog renders as a sibling of the form — nesting <form>s
          (ManualPanel has its own) is invalid HTML and would bubble submits. */}
      {scannerOpen ? (
        <BarcodeScanDialog
          onResolve={(product) => {
            chooseProduct(product.id)
            setScannerOpen(false)
          }}
          onClose={() => setScannerOpen(false)}
        />
      ) : null}
    </>
  )
}

function EditModal({
  db,
  row,
  onClose,
  ...options
}: FieldOptions & { db: Db; row: InventoryListRow; onClose: () => void }) {
  const [form, setForm] = useState(() => toInventoryForm(row))
  const [error, setError] = useState<string | null>(null)

  async function save(event: FormEvent) {
    event.preventDefault()
    const problem = await saveInventory(db, form, {
      isNew: false,
      id: row.id,
      previousOpenedAt: row.opened_at,
      previousLocationId: row.location_id,
    })
    setError(problem)
    if (!problem) onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Edit inventory"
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
        className="max-h-full w-full max-w-xl space-y-3 overflow-y-auto rounded-lg border border-neutral-700 bg-neutral-900 p-6"
      >
        <h2 className="text-lg font-semibold">Edit {row.product_name ?? "—"}</h2>
        <InventoryFields idPrefix="edit" form={form} onChange={setForm} {...options} />
        {error ? (
          <p role="alert" className="text-sm text-red-400">
            {error}
          </p>
        ) : null}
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

function Labeled({
  label,
  htmlFor,
  children,
}: {
  label: string
  htmlFor: string
  children: React.ReactNode
}) {
  return (
    <label htmlFor={htmlFor} className="flex flex-col gap-1 text-xs text-neutral-400">
      {label}
      {children}
    </label>
  )
}
