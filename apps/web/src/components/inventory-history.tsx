import {
  type AmountLeft,
  correctAmountLeft,
  formatPrice,
  formatQty,
  HISTORY_QUERY,
  type HistoryRow,
  historyLabel,
  type InventoryListRow,
  removeEvent,
  roundAmount,
  saveUse,
  toUseForm,
  UNITS_FOR_PRODUCT_QUERY,
  type UseForm,
  WASTE_REASONS,
  type WasteReason,
} from "@kitchen-manager/powersync"
import { usePowerSync, useQuery } from "@powersync/react"
import { type FormEvent, type ReactNode, useState } from "react"

// The dialogs for an item's history: logging a use, and seeing (and fixing)
// everything logged so far.

const inputClass =
  "w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-neutral-100 outline-none focus:border-sky-500"
const secondaryButton =
  "rounded-lg border border-neutral-700 px-4 py-2 text-sm text-neutral-300 hover:border-neutral-500"
const primaryButton =
  "rounded-lg bg-sky-500 px-4 py-2 font-medium text-neutral-950 transition hover:bg-sky-400"

type UnitRow = { id: string; abbreviation: string; category: string }
export type Convert = (qty: number, fromId: string, toId: string) => number | null

// "0.8 Big bag (800 g)": the amount in the item's unit, plus what it holds when
// that's a named unit.
export function amountText(
  qty: number,
  row: InventoryListRow,
  inStandardUnit: (qty: number, fromId: string) => { amount: number; abbreviation: string } | null,
) {
  const main = `${roundAmount(qty)} ${row.unit_abbrev ?? ""}`.trim()
  if (row.unit_category !== "product") return main
  const found = inStandardUnit(qty, row.unit_id)
  return found ? `${main} (${roundAmount(found.amount)} ${found.abbreviation})` : main
}

export function Dialog({
  label,
  onClose,
  children,
}: {
  label: string
  onClose: () => void
  children: ReactNode
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={label}
      // Only a press that starts on the backdrop closes, not a text selection
      // dragged out of an input.
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose()
      }}
    >
      <div className="max-h-full w-full max-w-xl space-y-4 overflow-y-auto rounded-lg border border-neutral-700 bg-neutral-900 p-6">
        {children}
      </div>
    </div>
  )
}

// Log some of an item as used or wasted, or (with `entry`) fix an earlier entry.
// Any unit can be used. If the app can't convert it to the item's unit, it says
// so and offers to add a conversion, but saves anyway.
export function UseDialog({
  row,
  entry,
  convert,
  onAddConversion,
  onClose,
}: {
  row: InventoryListRow
  entry?: HistoryRow
  convert: Convert
  onAddConversion: () => void
  onClose: () => void
}) {
  const db = usePowerSync()
  const { data: units } = useQuery<UnitRow>(UNITS_FOR_PRODUCT_QUERY, [row.product_id])
  const [form, setForm] = useState<UseForm>(() => toUseForm(row, entry))
  const [error, setError] = useState<string | null>(null)
  const set = (patch: Partial<UseForm>) => setForm((f) => ({ ...f, ...patch }))

  const unit = units.find((u) => u.id === form.unitId)
  const unconvertible = form.unitId !== row.unit_id && convert(1, form.unitId, row.unit_id) === null

  async function save(event: FormEvent) {
    event.preventDefault()
    const problem = await saveUse(db, row.id, form, entry?.id)
    setError(problem)
    if (!problem) onClose()
  }

  const title = `${entry ? "Fix entry for" : "Use"} ${row.product_name ?? "—"}`
  return (
    <Dialog label={title} onClose={onClose}>
      <form onSubmit={save} className="space-y-3">
        <h2 className="text-lg font-semibold">{title}</h2>
        <fieldset className="flex gap-4 text-sm text-neutral-300">
          <legend className="sr-only">Used or wasted</legend>
          {(["used", "wasted"] as const).map((kind) => (
            <label key={kind} className="flex items-center gap-2">
              <input
                type="radio"
                name="kind"
                checked={form.kind === kind}
                onChange={() => set({ kind })}
                className="accent-sky-500"
              />
              {kind === "used" ? "Used" : "Wasted"}
            </label>
          ))}
        </fieldset>
        <div className="grid grid-cols-2 gap-3">
          <Labeled label="Amount" htmlFor="use-qty">
            <input
              id="use-qty"
              autoFocus
              inputMode="decimal"
              value={form.qty}
              onChange={(e) => set({ qty: e.target.value })}
              placeholder="0"
              className={inputClass}
            />
          </Labeled>
          <Labeled label="Unit" htmlFor="use-unit">
            <select
              id="use-unit"
              value={form.unitId}
              onChange={(e) => set({ unitId: e.target.value })}
              className={inputClass}
            >
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.category === "product" ? u.abbreviation : `${u.abbreviation} · ${u.category}`}
                </option>
              ))}
            </select>
          </Labeled>
        </div>
        {unconvertible ? (
          <div role="status" className="rounded-lg border border-amber-700/60 p-3 text-sm">
            <p className="text-amber-300">
              The app doesn't know how much {unit?.abbreviation ?? "this unit"} is in{" "}
              {row.unit_abbrev ?? "the unit you bought"} of {row.product_name}. This will be saved,
              but not taken off the amount left until you add a conversion.
            </p>
            <button
              type="button"
              onClick={onAddConversion}
              className="mt-2 text-sky-400 hover:underline"
            >
              Add a conversion
            </button>
          </div>
        ) : null}
        <div className="grid grid-cols-2 gap-3">
          {form.kind === "wasted" ? (
            <Labeled label="Why (optional)" htmlFor="use-reason">
              <select
                id="use-reason"
                value={form.reason}
                onChange={(e) => set({ reason: e.target.value as WasteReason | "" })}
                className={inputClass}
              >
                <option value="">—</option>
                {WASTE_REASONS.map((reason) => (
                  <option key={reason} value={reason}>
                    {reason[0]?.toUpperCase()}
                    {reason.slice(1)}
                  </option>
                ))}
              </select>
            </Labeled>
          ) : (
            <span />
          )}
          <Labeled label="Date" htmlFor="use-date">
            <input
              id="use-date"
              type="date"
              required
              value={form.date}
              onChange={(e) => set({ date: e.target.value })}
              className={inputClass}
            />
          </Labeled>
        </div>
        {error ? (
          <p role="alert" className="text-sm text-red-400">
            {error}
          </p>
        ) : null}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className={secondaryButton}>
            Cancel
          </button>
          <button type="submit" className={primaryButton}>
            Save
          </button>
        </div>
      </form>
    </Dialog>
  )
}

// What was bought, what's left, and every entry since, each removable. Used and
// wasted entries can be fixed. The amount left can be corrected directly.
export function HistoryDialog({
  row,
  amount,
  currency,
  convert,
  inStandardUnit,
  onAddConversion,
  onClose,
}: {
  row: InventoryListRow
  amount: AmountLeft
  currency: string | null
  convert: Convert
  inStandardUnit: (qty: number, fromId: string) => { amount: number; abbreviation: string } | null
  onAddConversion: () => void
  onClose: () => void
}) {
  const db = usePowerSync()
  const { data: entries } = useQuery<HistoryRow>(HISTORY_QUERY, [row.id])
  const [fixing, setFixing] = useState<HistoryRow | null>(null)
  const [actual, setActual] = useState("")
  const [error, setError] = useState<string | null>(null)

  async function correct(event: FormEvent) {
    event.preventDefault()
    const problem = await correctAmountLeft(db, row, amount.left, actual)
    setError(problem)
    if (!problem) setActual("")
  }

  const uncountable = (entry: HistoryRow) =>
    entry.unit_id !== null &&
    entry.unit_id !== row.unit_id &&
    convert(1, entry.unit_id, row.unit_id) === null

  if (fixing) {
    return (
      <UseDialog
        row={row}
        entry={fixing}
        convert={convert}
        onAddConversion={onAddConversion}
        onClose={() => setFixing(null)}
      />
    )
  }

  const purchased = (row.purchased_at ?? row.created_at ?? "").slice(0, 10)
  return (
    <Dialog label={`History for ${row.product_name ?? "—"}`} onClose={onClose}>
      <h2 className="text-lg font-semibold">{row.product_name ?? "—"}</h2>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <dt className="text-neutral-400">Bought</dt>
        <dd>
          {amountText(formatQty(row.qty), row, inStandardUnit)} on {purchased}
          {row.price ? ` for ${formatPrice(row.price, currency)}` : ""}
        </dd>
        <dt className="text-neutral-400">Left</dt>
        <dd data-testid="amount-left">{amountText(amount.left, row, inStandardUnit)}</dd>
      </dl>
      {amount.uncounted > 0 ? (
        <p className="text-sm text-amber-300">
          Entries marked "not counted" are in a unit the app can't convert yet.{" "}
          <button type="button" onClick={onAddConversion} className="text-sky-400 hover:underline">
            Add a conversion
          </button>
        </p>
      ) : null}

      <form onSubmit={correct} className="flex items-end gap-2">
        <Labeled label={`Actually left (${row.unit_abbrev ?? ""})`} htmlFor="actual-left">
          <input
            id="actual-left"
            inputMode="decimal"
            value={actual}
            onChange={(e) => setActual(e.target.value)}
            placeholder={String(roundAmount(amount.left))}
            className={inputClass}
          />
        </Labeled>
        <button type="submit" disabled={!actual.trim()} className={`${secondaryButton} shrink-0`}>
          Correct
        </button>
      </form>
      {error ? (
        <p role="alert" className="text-sm text-red-400">
          {error}
        </p>
      ) : null}

      <ul className="space-y-1">
        {entries.length === 0 ? (
          <li className="text-sm text-neutral-500">Nothing logged yet.</li>
        ) : null}
        {entries.map((entry) => (
          <li
            key={entry.id}
            className="flex items-center justify-between gap-3 rounded-lg border border-neutral-800 px-3 py-2 text-sm"
          >
            <span>
              <span className="text-neutral-500">{entry.occurred_at.slice(0, 10)}</span>{" "}
              <span className="text-neutral-100">{historyLabel(entry)}</span>
              {uncountable(entry) ? (
                <span className="ml-2 text-xs text-amber-300">not counted</span>
              ) : null}
            </span>
            <span className="flex gap-3">
              {entry.kind === "used" || entry.kind === "wasted" ? (
                <button
                  type="button"
                  onClick={() => setFixing(entry)}
                  aria-label={`Edit ${historyLabel(entry)}`}
                  className="text-neutral-500 transition hover:text-sky-400"
                >
                  Edit
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => removeEvent(db, entry.id)}
                aria-label={`Remove ${historyLabel(entry)}`}
                className="text-neutral-600 transition hover:text-red-400"
              >
                ✕
              </button>
            </span>
          </li>
        ))}
      </ul>
      <div className="flex justify-end">
        <button type="button" onClick={onClose} className={secondaryButton}>
          Close
        </button>
      </div>
    </Dialog>
  )
}

function Labeled({
  label,
  htmlFor,
  children,
}: {
  label: string
  htmlFor: string
  children: ReactNode
}) {
  return (
    <label htmlFor={htmlFor} className="flex flex-1 flex-col gap-1 text-xs text-neutral-400">
      {label}
      {children}
    </label>
  )
}
