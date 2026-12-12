import {
  addLocation,
  addSlot,
  CURRENCIES,
  deleteLocation,
  deleteSlot,
  deleteTag,
  HOUSEHOLD_QUERY,
  type HouseholdRow,
  LOCATIONS_QUERY,
  type LocationRow,
  MEAL_SLOTS_QUERY,
  type MealSlotRow,
  mergeTags,
  moveSlot,
  RECIPE_TAGS_QUERY,
  renameLocation,
  renameSlot,
  renameTag,
  setCurrency,
  TAG_NAME_MAX,
  TAGS_QUERY,
  type TagKind,
  type TagRow,
} from "@kitchen-manager/powersync"
import { usePowerSync, useQuery as usePowerSyncQuery } from "@powersync/react"
import { type FormEvent, useEffect, useState } from "react"
import { PowerSyncProvider } from "#/lib/powersync/provider"

const inputClass =
  "rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 outline-none focus:border-sky-500"

// Household-wide settings: the currency prices are entered in, where things
// are kept, meal plan slots, and product and recipe tags. Reads and writes the local PowerSync database, so it works offline.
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
            <MealSlots />
            <Tags kind="product" />
            <Tags kind="recipe" />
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

// The meal plan's slots ("Breakfast", "Dinner"): add, rename, reorder,
// delete. "Other" is always there and isn't listed.
function MealSlots() {
  const db = usePowerSync()
  const { data: slots } = usePowerSyncQuery<MealSlotRow>(MEAL_SLOTS_QUERY)
  const [name, setName] = useState("")
  const [error, setError] = useState<string | null>(null)

  async function add(event: FormEvent) {
    event.preventDefault()
    const problem = await addSlot(db, name, slots)
    setError(problem)
    if (!problem) setName("")
  }

  return (
    <div className="space-y-3">
      <h3 className="text-sm text-neutral-400">Meals</h3>
      {slots.length === 0 ? (
        <p className="text-sm text-neutral-500">
          No meals: each day of the meal plan is one plain list.
        </p>
      ) : null}
      <ul className="space-y-2">
        {slots.map((slot, index) => (
          <MealSlotItem
            key={slot.id}
            slot={slot}
            slots={slots}
            index={index}
            onMove={(delta) => moveSlot(db, slots, index, delta)}
            onError={setError}
          />
        ))}
      </ul>
      <form onSubmit={add} className="flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Add a meal, e.g. Brunch"
          aria-label="New meal name"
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
        The meal plan splits each day into these, plus "Other". Deleting one moves what's planned in
        it to Other.
      </p>
    </div>
  )
}

function MealSlotItem({
  slot,
  slots,
  index,
  onMove,
  onError,
}: {
  slot: MealSlotRow
  slots: MealSlotRow[]
  index: number
  onMove: (delta: -1 | 1) => void
  onError: (message: string | null) => void
}) {
  const db = usePowerSync()
  const [draft, setDraft] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)

  async function save(event: FormEvent) {
    event.preventDefault()
    if (draft === null) return
    const problem = await renameSlot(db, slot.id, draft, slots)
    onError(problem)
    if (!problem) setDraft(null)
  }

  if (confirmDelete) {
    return (
      <li className="flex items-center justify-between gap-3 rounded-lg border border-red-900 px-3 py-2 text-sm">
        <span className="text-neutral-100">
          Delete "{slot.name}"? What's planned in it moves to Other.
        </span>
        <span className="flex shrink-0 gap-3">
          <button
            type="button"
            onClick={() => deleteSlot(db, slot.id)}
            className="text-red-400 hover:text-red-300"
          >
            Delete
          </button>
          <button
            type="button"
            onClick={() => setConfirmDelete(false)}
            className="text-neutral-500 hover:text-neutral-300"
          >
            Cancel
          </button>
        </span>
      </li>
    )
  }

  return (
    <li className="flex items-center justify-between gap-3 rounded-lg border border-neutral-800 px-3 py-2 text-sm">
      {draft === null ? (
        <>
          <span className="text-neutral-100">{slot.name}</span>
          <span className="flex gap-3">
            <button
              type="button"
              disabled={index === 0}
              onClick={() => onMove(-1)}
              aria-label={`Move meal ${slot.name} up`}
              className="text-neutral-500 transition hover:text-sky-400 disabled:opacity-30"
            >
              ↑
            </button>
            <button
              type="button"
              disabled={index === slots.length - 1}
              onClick={() => onMove(1)}
              aria-label={`Move meal ${slot.name} down`}
              className="text-neutral-500 transition hover:text-sky-400 disabled:opacity-30"
            >
              ↓
            </button>
            <button
              type="button"
              onClick={() => setDraft(slot.name)}
              aria-label={`Rename meal ${slot.name}`}
              className="text-neutral-500 transition hover:text-sky-400"
            >
              Rename
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              aria-label={`Delete meal ${slot.name}`}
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
            aria-label={`New name for meal ${slot.name}`}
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

// "3 products", "1 recipe".
const things = (kind: TagKind) => (n: number) => `${n} ${kind}${n === 1 ? "" : "s"}`

// Product or recipe tags: rename, merge (when renaming onto a taken name),
// delete. New tags are made while tagging a product or recipe.
function Tags({ kind }: { kind: TagKind }) {
  const { data: tags } = usePowerSyncQuery<TagRow>(
    kind === "product" ? TAGS_QUERY : RECIPE_TAGS_QUERY,
  )
  return (
    <div className="space-y-3">
      <h3 className="text-sm text-neutral-400">
        {kind === "product" ? "Product tags" : "Recipe tags"}
      </h3>
      {tags.length === 0 ? (
        <p className="text-sm text-neutral-500">No tags yet. Add them while editing a {kind}.</p>
      ) : (
        <ul className="space-y-2">
          {tags.map((t) => (
            <TagItem key={t.id} tag={t} kind={kind} />
          ))}
        </ul>
      )}
      <p className="text-xs text-neutral-500">
        New tags are added from a {kind}. Deleting a tag takes it off every {kind}.
      </p>
    </div>
  )
}

function TagItem({ tag, kind }: { tag: TagRow; kind: TagKind }) {
  const products = things(kind)
  // "tag" for products (as before), "recipe tag" for recipes, so labels stay
  // unique when both lists have a tag called "Baking".
  const tagWord = kind === "product" ? "tag" : "recipe tag"
  const db = usePowerSync()
  const [draft, setDraft] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  // Set when the rename was refused because another tag has the name.
  const [clash, setClash] = useState<TagRow | null>(null)
  const [merge, setMerge] = useState(false)
  const [keep, setKeep] = useState<"theirs" | "mine">("theirs")
  const [confirmDelete, setConfirmDelete] = useState(false)

  const reset = () => {
    setDraft(null)
    setError(null)
    setClash(null)
    setMerge(false)
    setKeep("theirs")
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    if (draft === null) return
    if (clash && merge) {
      const name = keep === "theirs" ? clash.name : tag.name
      const problem = await mergeTags(db, tag.id, clash.id, name, kind)
      if (problem) setError(problem)
      else reset()
      return
    }
    const result = await renameTag(db, tag.id, draft, kind)
    setError(result.problem)
    setClash(result.problem ? (result.clash ?? null) : null)
    setMerge(false)
    if (!result.problem) reset()
  }

  if (confirmDelete) {
    return (
      <li className="flex items-center justify-between gap-3 rounded-lg border border-red-900/60 px-3 py-2 text-sm">
        <span className="text-neutral-300">
          Delete "{tag.name}"? It comes off {products(tag.use_count)}.
        </span>
        <span className="flex shrink-0 gap-3">
          <button
            type="button"
            onClick={() => deleteTag(db, tag.id, kind)}
            className="text-red-400 hover:text-red-300"
          >
            Delete
          </button>
          <button
            type="button"
            onClick={() => setConfirmDelete(false)}
            className="text-neutral-500 hover:text-neutral-300"
          >
            Cancel
          </button>
        </span>
      </li>
    )
  }

  if (draft === null) {
    return (
      <li className="flex items-center justify-between gap-3 rounded-lg border border-neutral-800 px-3 py-2 text-sm">
        <span>
          <span className="text-neutral-100">{tag.name}</span>
          <span className="ml-2 text-xs text-neutral-500">{products(tag.use_count)}</span>
        </span>
        <span className="flex gap-3">
          <button
            type="button"
            onClick={() => setDraft(tag.name)}
            aria-label={`Rename ${tagWord} ${tag.name}`}
            className="text-neutral-500 transition hover:text-sky-400"
          >
            Rename
          </button>
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            aria-label={`Delete ${tagWord} ${tag.name}`}
            className="text-neutral-600 transition hover:text-red-400"
          >
            ✕
          </button>
        </span>
      </li>
    )
  }

  return (
    <li className="space-y-2 rounded-lg border border-neutral-800 px-3 py-2 text-sm">
      <form onSubmit={save} className="space-y-2">
        <div className="flex gap-2">
          <input
            // biome-ignore lint/a11y/noAutofocus: focus the field the user just asked to edit
            autoFocus
            value={draft}
            maxLength={TAG_NAME_MAX}
            onChange={(e) => {
              setDraft(e.target.value)
              setError(null)
              setClash(null)
              setMerge(false)
            }}
            aria-label={`New name for ${kind === "product" ? "" : "recipe tag "}${tag.name}`}
            className={`${inputClass} flex-1`}
          />
          <button type="submit" className="text-sky-400 hover:text-sky-300">
            {clash && merge ? "Merge" : "Save"}
          </button>
          <button type="button" onClick={reset} className="text-neutral-500 hover:text-neutral-300">
            Cancel
          </button>
        </div>
        {error ? (
          <p role="alert" className="text-red-400">
            {error}
          </p>
        ) : null}
        {clash ? (
          <div className="space-y-2 rounded-lg border border-neutral-800 p-3">
            <label className="flex items-start gap-2 text-neutral-300">
              <input
                type="checkbox"
                checked={merge}
                onChange={(e) => setMerge(e.target.checked)}
                className="mt-1 accent-sky-500"
              />
              <span>
                Merge "{tag.name}" into "{clash.name}" instead. Its {products(tag.use_count)} get
                the merged tag. This can't be undone.
              </span>
            </label>
            {merge ? (
              <fieldset className="flex flex-wrap gap-4 pl-6 text-neutral-300">
                <legend className="mb-1 text-xs text-neutral-500">Keep the name</legend>
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name={`keep-${tag.id}`}
                    checked={keep === "theirs"}
                    onChange={() => setKeep("theirs")}
                    className="accent-sky-500"
                  />
                  {clash.name}
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name={`keep-${tag.id}`}
                    checked={keep === "mine"}
                    onChange={() => setKeep("mine")}
                    className="accent-sky-500"
                  />
                  {tag.name}
                </label>
              </fieldset>
            ) : null}
          </div>
        ) : null}
      </form>
    </li>
  )
}
