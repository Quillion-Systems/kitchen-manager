import {
  addDays,
  addPlanEntry,
  type DayGroup,
  dayGroups,
  deletePlanEntry,
  emptyPlanEntryForm,
  HOUSEHOLD_SIZE_QUERY,
  MEAL_SLOTS_QUERY,
  type MealSlotRow,
  movePlanEntry,
  type Plan,
  type PlanEntryForm,
  type PlanEntryRow,
  PRODUCTS_QUERY,
  type ProductRow,
  planDate,
  planQueryFor,
  RECIPES_QUERY,
  type RecipeListRow,
  UNITS_QUERY,
  type UnitOption,
  weekDates,
} from "@kitchen-manager/powersync"
import { usePowerSync, useQuery as usePowerSyncQuery } from "@powersync/react"
import { Link } from "@tanstack/react-router"
import { type FormEvent, useState } from "react"
import { useSession } from "#/lib/auth-client"
import { NAMED_UNITS_ALL_QUERY, type NamedUnit, UnitSelect } from "./recipe-editor"

// The meal plan, a week at a time: each day split into the household's meal
// slots plus "Other", with an Add button in each. Basic usability only; the
// designed version replaces it (see ClickUp "Meal plan 4").

const inputClass =
  "rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 outline-none focus:border-sky-500"
const smallButton = "text-xs text-neutral-500 transition hover:text-sky-400 disabled:opacity-30"

// "Monday 14 Dec". Dates are calendar dates, so they're shown in UTC, where
// "2026-12-14" is midnight on the 14th, never the evening before.
const dayLabel = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  })
const shortLabel = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  })

export function MealPlanWeek({
  week,
  onWeek,
}: {
  // The Monday of the week shown.
  week: string
  // Shows the week with this date in it.
  onWeek: (date: string) => void
}) {
  const { data: session } = useSession()
  const { data: size } = usePowerSyncQuery<{ people: number }>(HOUSEHOLD_SIZE_QUERY)
  const shared = (size[0]?.people ?? 1) > 1
  const [tab, setTab] = useState<Plan>("household")
  // With one person, the only plan is the household's.
  const plan: Plan = shared ? tab : "household"

  const days = weekDates(week)
  const today = planDate()
  const { data: slots } = usePowerSyncQuery<MealSlotRow>(MEAL_SLOTS_QUERY)
  const { data: entries, isLoading } = usePowerSyncQuery<PlanEntryRow>(planQueryFor(plan), [
    days[0],
    days[6],
  ])

  return (
    <div className="space-y-6">
      {shared ? (
        <div role="tablist" aria-label="Plan" className="flex gap-2">
          {(["household", "personal"] as const).map((p) => (
            <button
              key={p}
              type="button"
              role="tab"
              aria-selected={tab === p}
              onClick={() => setTab(p)}
              className={`rounded-md border px-3 py-1 text-sm transition ${
                tab === p
                  ? "border-sky-500 text-sky-300"
                  : "border-neutral-700 text-neutral-400 hover:text-neutral-100"
              }`}
            >
              {p === "household" ? "Household" : "Personal"}
            </button>
          ))}
        </div>
      ) : null}

      <nav aria-label="Weeks" className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <button
          type="button"
          onClick={() => onWeek(addDays(week, -7))}
          className="text-neutral-400 hover:text-sky-400"
        >
          ← Previous week
        </button>
        <span className="text-neutral-300">
          {shortLabel(days[0] ?? week)} – {shortLabel(days[6] ?? week)}
        </span>
        <span className="flex gap-4">
          {days.includes(today) ? null : (
            <button
              type="button"
              onClick={() => onWeek(today)}
              className="text-neutral-400 hover:text-sky-400"
            >
              This week
            </button>
          )}
          <button
            type="button"
            onClick={() => onWeek(addDays(week, 7))}
            className="text-neutral-400 hover:text-sky-400"
          >
            Next week →
          </button>
        </span>
      </nav>

      {isLoading ? (
        <p className="text-sm text-neutral-500">Loading…</p>
      ) : (
        <ol className="space-y-4">
          {days.map((date) => (
            <Day
              key={`${plan}-${date}`}
              date={date}
              isToday={date === today}
              groups={dayGroups(
                entries.filter((e) => e.date === date),
                slots,
              )}
              plan={plan}
              userId={session?.user.id ?? ""}
            />
          ))}
        </ol>
      )}
    </div>
  )
}

function Day({
  date,
  isToday,
  groups,
  plan,
  userId,
}: {
  date: string
  isToday: boolean
  groups: DayGroup<PlanEntryRow>[]
  plan: Plan
  userId: string
}) {
  const label = dayLabel(date)
  return (
    <li
      aria-label={label}
      className={`rounded-xl border bg-neutral-900 p-4 ${isToday ? "border-sky-700" : "border-neutral-800"}`}
    >
      <h2 className="mb-3 flex items-center gap-2 font-medium">
        {label}
        {isToday ? <span className="text-xs font-normal text-sky-400">Today</span> : null}
      </h2>
      <div className="space-y-3">
        {groups.map((group) => (
          <Group
            key={group.slot?.id ?? "other"}
            group={group}
            date={date}
            dayLabel={label}
            plan={plan}
            userId={userId}
          />
        ))}
      </div>
    </li>
  )
}

function Group({
  group,
  date,
  dayLabel,
  plan,
  userId,
}: {
  group: DayGroup<PlanEntryRow>
  date: string
  dayLabel: string
  plan: Plan
  userId: string
}) {
  const db = usePowerSync()
  const [adding, setAdding] = useState(false)
  const where = group.label ? `${group.label} on ${dayLabel}` : dayLabel
  return (
    <section aria-label={where}>
      {group.label ? (
        <h3 className="text-xs uppercase tracking-wider text-neutral-500">{group.label}</h3>
      ) : null}
      {group.entries.length ? (
        <ul className="mt-1 space-y-1">
          {group.entries.map((entry, index) => (
            <li
              key={entry.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-neutral-800 px-3 py-2 text-sm"
            >
              <EntryText entry={entry} />
              <span className="flex shrink-0 gap-3">
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() => movePlanEntry(db, group.entries, index, -1)}
                  aria-label={`Move ${entry.display_name} up`}
                  className={smallButton}
                >
                  ↑
                </button>
                <button
                  type="button"
                  disabled={index === group.entries.length - 1}
                  onClick={() => movePlanEntry(db, group.entries, index, 1)}
                  aria-label={`Move ${entry.display_name} down`}
                  className={smallButton}
                >
                  ↓
                </button>
                <button
                  type="button"
                  onClick={() => deletePlanEntry(db, entry.id)}
                  aria-label={`Remove ${entry.display_name}`}
                  className="text-xs text-neutral-600 transition hover:text-red-400"
                >
                  ✕
                </button>
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      {adding ? (
        <AddEntry
          place={{ plan, userId, date, slot: group.slot }}
          where={where}
          onDone={() => setAdding(false)}
        />
      ) : (
        <button
          type="button"
          onClick={() => setAdding(true)}
          aria-label={`Add to ${where}`}
          className="mt-1 text-xs text-sky-400 hover:text-sky-300"
        >
          + Add
        </button>
      )}
    </section>
  )
}

function EntryText({ entry }: { entry: PlanEntryRow }) {
  const detail =
    entry.kind === "recipe"
      ? entry.servings
        ? `${entry.servings} ${entry.servings === 1 ? "serving" : "servings"}`
        : null
      : entry.kind === "product" && (entry.amount !== null || entry.unit_label)
        ? [entry.amount, entry.unit_label].filter((v) => v !== null && v !== "").join(" ")
        : null
  return (
    <span className="min-w-0">
      {entry.kind === "recipe" && entry.recipe_id ? (
        <Link
          to="/recipes/$recipeId"
          params={{ recipeId: entry.recipe_id }}
          className="text-neutral-100 hover:text-sky-300"
        >
          {entry.display_name}
        </Link>
      ) : (
        <span className={entry.kind === "note" ? "text-neutral-300 italic" : "text-neutral-100"}>
          {entry.display_name}
        </span>
      )}
      {detail ? <span className="ml-2 text-xs text-neutral-500">{detail}</span> : null}
    </span>
  )
}

const KINDS = [
  { value: "recipe", label: "Recipe" },
  { value: "product", label: "Product" },
  { value: "note", label: "Note" },
] as const

function AddEntry({
  place,
  where,
  onDone,
}: {
  place: Parameters<typeof addPlanEntry>[1]
  where: string
  onDone: () => void
}) {
  const db = usePowerSync()
  const [form, setForm] = useState<PlanEntryForm>(emptyPlanEntryForm())
  const [error, setError] = useState<string | null>(null)
  const { data: recipes } = usePowerSyncQuery<RecipeListRow>(RECIPES_QUERY)
  const { data: products } = usePowerSyncQuery<ProductRow>(PRODUCTS_QUERY)
  const { data: units } = usePowerSyncQuery<UnitOption>(UNITS_QUERY)
  const { data: namedUnits } = usePowerSyncQuery<NamedUnit>(NAMED_UNITS_ALL_QUERY)
  const set = (changes: Partial<PlanEntryForm>) => {
    setForm({ ...form, ...changes })
    setError(null)
  }
  const recipe = recipes.find((r) => r.id === form.recipeId)
  const idFor = (field: string) => `${place.date}-${place.slot?.id ?? "other"}-${field}`

  async function save(event: FormEvent) {
    event.preventDefault()
    const problem = await addPlanEntry(db, place, form)
    setError(problem)
    if (!problem) onDone()
  }

  return (
    <form
      onSubmit={save}
      aria-label={`Add to ${where}`}
      className="mt-2 space-y-3 rounded-lg border border-neutral-700 p-3"
    >
      <fieldset className="flex gap-4 text-sm">
        <legend className="sr-only">What to add</legend>
        {KINDS.map((k) => (
          <label key={k.value} className="flex items-center gap-1.5 text-neutral-300">
            <input
              type="radio"
              name={idFor("kind")}
              checked={form.kind === k.value}
              onChange={() => set(emptyPlanEntryForm(k.value))}
            />
            {k.label}
          </label>
        ))}
      </fieldset>

      {form.kind === "recipe" ? (
        recipes.length === 0 ? (
          <p className="text-sm text-neutral-500">
            No recipes yet.{" "}
            <Link to="/recipes/new" className="text-sky-400 hover:underline">
              Add one
            </Link>
            .
          </p>
        ) : (
          <div className="flex flex-wrap gap-3">
            <div className="flex flex-1 flex-col gap-1 text-xs text-neutral-400">
              <label htmlFor={idFor("recipe")}>Recipe</label>
              <select
                id={idFor("recipe")}
                value={form.recipeId ?? ""}
                onChange={(e) => set({ recipeId: e.target.value || null, servings: "" })}
                className={inputClass}
              >
                <option value="">Choose…</option>
                {recipes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title}
                  </option>
                ))}
              </select>
            </div>
            <label className="flex w-28 flex-col gap-1 text-xs text-neutral-400">
              Servings
              <input
                value={form.servings}
                onChange={(e) => set({ servings: e.target.value })}
                inputMode="numeric"
                placeholder={recipe?.servings ? String(recipe.servings) : "Optional"}
                className={inputClass}
              />
            </label>
          </div>
        )
      ) : form.kind === "product" ? (
        products.length === 0 ? (
          <p className="text-sm text-neutral-500">
            No products yet.{" "}
            <Link to="/products" className="text-sky-400 hover:underline">
              Add one
            </Link>
            .
          </p>
        ) : (
          <div className="flex flex-wrap gap-3">
            <div className="flex flex-1 flex-col gap-1 text-xs text-neutral-400">
              <label htmlFor={idFor("product")}>Product</label>
              <select
                id={idFor("product")}
                value={form.productId ?? ""}
                onChange={(e) => set({ productId: e.target.value || null, unitId: null })}
                className={inputClass}
              >
                <option value="">Choose…</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <label className="flex w-24 flex-col gap-1 text-xs text-neutral-400">
              Amount
              <input
                value={form.amount}
                onChange={(e) => set({ amount: e.target.value })}
                placeholder="Optional"
                className={inputClass}
              />
            </label>
            <div className="flex flex-col gap-1 text-xs text-neutral-400">
              <label htmlFor={idFor("unit")}>Unit</label>
              <UnitSelect
                id={idFor("unit")}
                value={form.unitId}
                onChange={(unitId) => set({ unitId })}
                units={units}
                productUnits={namedUnits.filter((u) => u.product_id === form.productId)}
              />
            </div>
          </div>
        )
      ) : (
        <label className="flex flex-col gap-1 text-xs text-neutral-400">
          Note
          <input
            value={form.text}
            onChange={(e) => set({ text: e.target.value })}
            placeholder="e.g. Leftovers, Eating out"
            className={inputClass}
          />
        </label>
      )}

      {error ? (
        <p role="alert" className="text-sm text-red-400">
          {error}
        </p>
      ) : null}
      <div className="flex gap-3 text-sm">
        <button
          type="submit"
          className="rounded-lg bg-sky-500 px-3 py-1.5 font-medium text-neutral-950 transition hover:bg-sky-400"
        >
          Add
        </button>
        <button type="button" onClick={onDone} className="text-neutral-500 hover:text-neutral-300">
          Cancel
        </button>
      </div>
    </form>
  )
}
