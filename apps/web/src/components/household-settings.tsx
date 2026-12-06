import {
  addLocation,
  CURRENCIES,
  deleteLocation,
  HOUSEHOLD_QUERY,
  type HouseholdRow,
  LOCATIONS_QUERY,
  type LocationRow,
  renameLocation,
  setCurrency,
} from "@kitchen-manager/powersync"
import { usePowerSync, useQuery as usePowerSyncQuery } from "@powersync/react"
import { type FormEvent, useEffect, useState } from "react"
import { PowerSyncProvider } from "#/lib/powersync/provider"

const inputClass =
  "rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 outline-none focus:border-sky-500"

// Household-wide settings: the currency prices are entered in, and where things
// are kept. Reads and writes the local PowerSync database, so it works offline.
export function HouseholdSettings() {
  // PowerSync (wa-sqlite) can't run during SSR.
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  return (
    <section className="rounded-xl border border-neutral-800 bg-neutral-900 p-6">
      <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-neutral-400">
        Household
      </h2>
      {mounted ? (
        <PowerSyncProvider>
          <div className="space-y-6">
            <CurrencyField />
            <Locations />
          </div>
        </PowerSyncProvider>
      ) : null}
    </section>
  )
}

function CurrencyField() {
  const db = usePowerSync()
  const { data } = usePowerSyncQuery<HouseholdRow>(HOUSEHOLD_QUERY)
  const household = data[0]
  if (!household) return <p className="text-sm text-neutral-500">Loading…</p>

  const options = household.currency
    ? [...new Set([household.currency, ...CURRENCIES])].sort()
    : CURRENCIES
  return (
    <label htmlFor="currency" className="flex items-center justify-between text-sm">
      <span className="text-neutral-400">Currency for prices</span>
      <select
        id="currency"
        value={household.currency ?? ""}
        onChange={(e) => setCurrency(db, household.id, e.target.value)}
        className={inputClass}
      >
        {household.currency ? null : <option value="">Choose…</option>}
        {options.map((code) => (
          <option key={code} value={code}>
            {code}
          </option>
        ))}
      </select>
    </label>
  )
}

function Locations() {
  const db = usePowerSync()
  const { data: locations } = usePowerSyncQuery<LocationRow>(LOCATIONS_QUERY)
  const [name, setName] = useState("")
  const [error, setError] = useState<string | null>(null)

  async function add(event: FormEvent) {
    event.preventDefault()
    const problem = await addLocation(db, () => crypto.randomUUID(), name)
    setError(problem)
    if (!problem) setName("")
  }

  return (
    <div className="space-y-3">
      <h3 className="text-sm text-neutral-400">Locations</h3>
      <ul className="space-y-2">
        {locations.map((l) => (
          <LocationItem key={l.id} location={l} onError={setError} />
        ))}
      </ul>
      <form onSubmit={add} className="flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Add a location, e.g. Garage freezer"
          aria-label="New location name"
          className={`${inputClass} flex-1`}
        />
        <button
          type="submit"
          disabled={!name.trim()}
          className="rounded-lg bg-sky-500 px-3 py-2 text-sm font-medium text-neutral-950 transition hover:bg-sky-400 disabled:opacity-50"
        >
          Add
        </button>
      </form>
      {error ? (
        <p role="alert" className="text-sm text-red-400">
          {error}
        </p>
      ) : null}
      <p className="text-xs text-neutral-500">
        Deleting a location leaves its items with no location.
      </p>
    </div>
  )
}

function LocationItem({
  location,
  onError,
}: {
  location: LocationRow
  onError: (message: string | null) => void
}) {
  const db = usePowerSync()
  const [draft, setDraft] = useState<string | null>(null)

  async function save(event: FormEvent) {
    event.preventDefault()
    if (draft === null) return
    const problem = await renameLocation(db, location.id, draft)
    onError(problem)
    if (!problem) setDraft(null)
  }

  return (
    <li className="flex items-center justify-between gap-3 rounded-lg border border-neutral-800 px-3 py-2 text-sm">
      {draft === null ? (
        <>
          <span className="text-neutral-100">{location.name}</span>
          <span className="flex gap-3">
            <button
              type="button"
              onClick={() => setDraft(location.name)}
              aria-label={`Rename ${location.name}`}
              className="text-neutral-500 transition hover:text-sky-400"
            >
              Rename
            </button>
            <button
              type="button"
              onClick={() => deleteLocation(db, location.id)}
              aria-label={`Delete ${location.name}`}
              className="text-neutral-600 transition hover:text-red-400"
            >
              ✕
            </button>
          </span>
        </>
      ) : (
        <form onSubmit={save} className="flex flex-1 gap-2">
          <input
            // biome-ignore lint/a11y/noAutofocus: focus the field the user just asked to edit
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            aria-label={`New name for ${location.name}`}
            className={`${inputClass} flex-1`}
          />
          <button type="submit" className="text-sky-400 hover:text-sky-300">
            Save
          </button>
          <button
            type="button"
            onClick={() => {
              setDraft(null)
              onError(null)
            }}
            className="text-neutral-500 hover:text-neutral-300"
          >
            Cancel
          </button>
        </form>
      )}
    </li>
  )
}
