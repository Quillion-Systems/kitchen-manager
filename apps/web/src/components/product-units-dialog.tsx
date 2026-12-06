import {
  addNamedUnit,
  BRANDS_QUERY,
  CONVERSIONS_QUERY,
  type ConversionRow,
  deleteConversion,
  deleteNamedUnit,
  NAMED_UNITS_QUERY,
  PRODUCT_BRAND_QUERY,
  saveBrand,
  saveConversion,
  UNITS_QUERY,
  type UnitOption,
} from "@kitchen-manager/powersync"
import { usePowerSync, useQuery } from "@powersync/react"
import { type FormEvent, useState } from "react"

const inputClass =
  "rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-neutral-100 outline-none focus:border-sky-500"
const buttonClass =
  "rounded-lg border border-neutral-700 px-3 py-2 text-sm text-neutral-300 transition hover:border-sky-500 disabled:opacity-50"

const newId = () => crypto.randomUUID()

// A product's brand, its named units ("bottle"), and its conversion table
// ("1 bottle = 300 ml", "1 cup = 185 g").
export function ProductUnitsDialog({
  product,
  onClose,
}: {
  product: { id: string; name: string }
  onClose: () => void
}) {
  const db = usePowerSync()
  const { data: brands } = useQuery<{ id: string; name: string }>(BRANDS_QUERY)
  const { data: current } = useQuery<{ name: string }>(PRODUCT_BRAND_QUERY, [product.id])
  const { data: standardUnits } = useQuery<UnitOption>(UNITS_QUERY)
  const { data: namedUnits } = useQuery<UnitOption>(NAMED_UNITS_QUERY, [product.id])
  const { data: conversions } = useQuery<ConversionRow>(CONVERSIONS_QUERY, [product.id])

  // null = untouched, so the field follows the synced value.
  const [brandDraft, setBrandDraft] = useState<string | null>(null)
  const [fromId, setFromId] = useState("")
  const [amount, setAmount] = useState("")
  const [toId, setToId] = useState("")
  const [newName, setNewName] = useState("")
  const [error, setError] = useState<string | null>(null)

  const savedBrand = current[0]?.name ?? ""
  const units = [...namedUnits, ...standardUnits]
  const from = units.find((u) => u.id === fromId)
  // Standard units in one category already convert, so they aren't offered
  // against each other.
  const targets = units.filter(
    (u) =>
      u.id !== fromId &&
      (u.category === "product" || from?.category === "product" || u.category !== from?.category),
  )
  const canAdd = Boolean(from && toId && Number(amount) > 0)

  async function submitBrand(event: FormEvent) {
    event.preventDefault()
    await saveBrand(db, newId, product.id, brandDraft ?? savedBrand)
    setBrandDraft(null)
  }

  async function submitConversion(event: FormEvent) {
    event.preventDefault()
    if (!canAdd) return
    const problem = await saveConversion(db, newId, {
      productId: product.id,
      fromUnitId: fromId,
      amount: Number(amount),
      toUnitId: toId,
    })
    setError(problem)
    if (problem) return
    setFromId("")
    setAmount("")
    setToId("")
  }

  async function submitName(event: FormEvent) {
    event.preventDefault()
    const problem = await addNamedUnit(db, newId, product.id, newName)
    setError(problem)
    if (!problem) setNewName("")
  }

  const unitOptions = (list: UnitOption[]) => (
    <>
      {namedUnits.some((u) => list.includes(u)) ? (
        <optgroup label="This product">
          {list
            .filter((u) => u.category === "product")
            .map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
        </optgroup>
      ) : null}
      <optgroup label="Standard">
        {list
          .filter((u) => u.category !== "product")
          .map((u) => (
            <option key={u.id} value={u.id}>
              {u.abbreviation}
            </option>
          ))}
      </optgroup>
    </>
  )

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Brand and units"
      onClick={onClose}
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose()
      }}
    >
      {/* biome-ignore lint/a11y/noStaticElementInteractions: only stops clicks from reaching the backdrop. */}
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: only stops clicks from reaching the backdrop. */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-full w-full max-w-md space-y-5 overflow-y-auto rounded-lg border border-neutral-700 bg-neutral-900 p-6"
      >
        <h2 className="text-lg font-semibold">{product.name}</h2>

        <form onSubmit={submitBrand} className="space-y-1">
          <label htmlFor="product-brand" className="text-xs text-neutral-400">
            Brand
          </label>
          <div className="flex gap-2">
            <input
              id="product-brand"
              list="brand-options"
              maxLength={200}
              value={brandDraft ?? savedBrand}
              onChange={(e) => setBrandDraft(e.target.value)}
              placeholder="(none)"
              className={`min-w-0 flex-1 ${inputClass}`}
            />
            <datalist id="brand-options">
              {brands.map((b) => (
                <option key={b.id} value={b.name} />
              ))}
            </datalist>
            <button
              type="submit"
              disabled={(brandDraft ?? savedBrand).trim() === savedBrand}
              className={buttonClass}
            >
              Save brand
            </button>
          </div>
        </form>

        <div className="space-y-2">
          <h3 className="text-xs text-neutral-400">Names for this product</h3>
          {namedUnits.length === 0 ? (
            <p className="text-sm text-neutral-500">
              Add the ways it's sold, like bottle, bag or big bag.
            </p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {namedUnits.map((u) => (
                <li
                  key={u.id}
                  className="flex items-center gap-2 rounded border border-neutral-700 px-2 py-1 text-sm"
                >
                  {u.name}
                  <button
                    type="button"
                    onClick={async () => setError(await deleteNamedUnit(db, u.id))}
                    aria-label={`Delete unit ${u.name}`}
                    className="text-neutral-600 transition hover:text-red-400"
                  >
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          )}
          <form onSubmit={submitName} className="flex gap-2 text-sm">
            <input
              aria-label="New unit name"
              maxLength={50}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. bottle"
              className={`min-w-0 flex-1 ${inputClass}`}
            />
            <button type="submit" disabled={!newName.trim()} className={buttonClass}>
              Add name
            </button>
          </form>
        </div>

        <div className="space-y-2">
          <h3 className="text-xs text-neutral-400">Conversions</h3>
          {conversions.length === 0 ? (
            <p className="text-sm text-neutral-500">
              Say how units relate, like 1 bottle = 300 ml or 1 cup = 185 g.
            </p>
          ) : (
            <ul className="space-y-1">
              {conversions.map((c) => (
                <li key={c.id} className="flex justify-between text-sm">
                  <span>
                    1 {c.from_name} = {c.amount} {c.to_name}
                  </span>
                  <button
                    type="button"
                    onClick={() => deleteConversion(db, c.id)}
                    aria-label={`Delete 1 ${c.from_name} = ${c.amount} ${c.to_name}`}
                    className="text-neutral-600 transition hover:text-red-400"
                  >
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          )}
          <form onSubmit={submitConversion} className="flex flex-wrap items-center gap-2 text-sm">
            <span>1</span>
            <select
              aria-label="Unit"
              value={fromId}
              onChange={(e) => {
                setFromId(e.target.value)
                setToId("")
              }}
              className={inputClass}
            >
              <option value="">unit…</option>
              {unitOptions(units)}
            </select>
            <span>=</span>
            <input
              aria-label="Amount"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className={`w-20 ${inputClass}`}
            />
            <select
              aria-label="Amount unit"
              value={toId}
              onChange={(e) => setToId(e.target.value)}
              disabled={!from}
              className={inputClass}
            >
              <option value="">…</option>
              {unitOptions(targets)}
            </select>
            <button type="submit" disabled={!canAdd} className={buttonClass}>
              Set
            </button>
          </form>
          {error ? (
            <p role="alert" className="text-sm text-red-400">
              {error}
            </p>
          ) : null}
        </div>

        <div className="flex justify-end">
          <button type="button" onClick={onClose} className={buttonClass}>
            Done
          </button>
        </div>
      </div>
    </div>
  )
}
