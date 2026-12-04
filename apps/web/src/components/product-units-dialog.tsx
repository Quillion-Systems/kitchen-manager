import {
  BRANDS_QUERY,
  CONVERSIONS_QUERY,
  type ConversionRow,
  deleteConversion,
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

// A product's brand, and how much each unit of it holds ("1 package = 500 g").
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
  const { data: units } = useQuery<UnitOption>(UNITS_QUERY)
  const { data: conversions } = useQuery<ConversionRow>(CONVERSIONS_QUERY, [product.id])

  // null = untouched, so the field follows the synced value.
  const [brandDraft, setBrandDraft] = useState<string | null>(null)
  const [fromId, setFromId] = useState("")
  const [amount, setAmount] = useState("")
  const [toId, setToId] = useState("")

  const savedBrand = current[0]?.name ?? ""
  const from = units.find((u) => u.id === fromId)
  const targets = units.filter((u) => u.category !== "package" && u.category !== from?.category)
  const canAdd = Boolean(from && toId && Number(amount) > 0)

  async function submitBrand(event: FormEvent) {
    event.preventDefault()
    await saveBrand(db, newId, product.id, brandDraft ?? savedBrand)
    setBrandDraft(null)
  }

  async function submitConversion(event: FormEvent) {
    event.preventDefault()
    if (!canAdd) return
    await saveConversion(db, newId, {
      productId: product.id,
      fromUnitId: fromId,
      amount: Number(amount),
      toUnitId: toId,
    })
    setFromId("")
    setAmount("")
    setToId("")
  }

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
        className="w-full max-w-md space-y-5 rounded-lg border border-neutral-700 bg-neutral-900 p-6"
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
          <h3 className="text-xs text-neutral-400">Units</h3>
          {conversions.length === 0 ? (
            <p className="text-sm text-neutral-500">
              Say how much a unit holds, like 1 package = 500 g.
            </p>
          ) : (
            <ul className="space-y-1">
              {conversions.map((c) => (
                <li key={c.id} className="flex justify-between text-sm">
                  <span>
                    1 {c.from_name} = {c.amount} {c.to_abbrev}
                  </span>
                  <button
                    type="button"
                    onClick={() => deleteConversion(db, c.id)}
                    aria-label={`Delete ${c.from_name} size`}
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
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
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
              {targets.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.abbreviation}
                </option>
              ))}
            </select>
            <button type="submit" disabled={!canAdd} className={buttonClass}>
              Set
            </button>
          </form>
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
