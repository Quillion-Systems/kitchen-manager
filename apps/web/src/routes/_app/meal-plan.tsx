import {
  addPlanEntry,
  addSlot,
  HOUSEHOLD_SIZE_QUERY,
  MEAL_SLOTS_QUERY,
  type MealSlotRow,
  type Plan,
  type PlanEntryRow,
  PRODUCTS_QUERY,
  type ProductRow,
  placePlanEntry,
  placeSlot,
  planDate,
  planDateLabel,
  planDateSchema,
  planQueryFor,
  RECIPES_QUERY,
  type RecipeListRow,
  removePlanEntry,
  removeSlot,
  renameSlot,
  spotOf,
  UNITS_QUERY,
  type UnitOption,
  weekDates,
  weekStart,
} from "@kitchen-manager/powersync"
import { usePowerSync, useQuery as usePowerSyncQuery } from "@powersync/react"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { useState } from "react"
import { MealPlanView, useMealPlanMode } from "#/components/meal-plan-view"
import { MealSlotSettings } from "#/components/meal-slot-settings"
import { NAMED_UNITS_ALL_QUERY, type NamedUnit } from "#/components/recipe-editor"
import { Toast } from "#/components/toast"
import { useSession } from "#/lib/auth-client"

// ?date=2026-12-30 keeps the day shown (or a day of the week shown) across
// reloads and in links. Old ?week= links still work.
export const Route = createFileRoute("/_app/meal-plan")({
  component: MealPlan,
  validateSearch: (search: Record<string, unknown>): { date?: string } => {
    const date = planDateSchema.safeParse(search.date ?? search.week)
    return date.success ? { date: date.data } : {}
  },
})

type Undoable = { id: number; message: string; undo: () => Promise<void> | void }

function MealPlan() {
  const db = usePowerSync()
  const navigate = useNavigate({ from: "/meal-plan" })
  const { data: session } = useSession()
  const today = planDate()
  const date = Route.useSearch().date ?? today
  const [view, setView] = useMealPlanMode()
  const [editingSlots, setEditingSlots] = useState(false)
  const [toast, setToast] = useState<Undoable | null>(null)
  const show = (message: string, undo: Undoable["undo"]) =>
    setToast({ id: Date.now(), message, undo })

  const { data: size } = usePowerSyncQuery<{ people: number }>(HOUSEHOLD_SIZE_QUERY)
  const shared = (size[0]?.people ?? 1) > 1
  const [tab, setTab] = useState<Plan>("household")
  // With one person, the only plan is the household's.
  const plan: Plan = shared ? tab : "household"

  const days = weekDates(weekStart(date))
  const { data: slots } = usePowerSyncQuery<MealSlotRow>(MEAL_SLOTS_QUERY)
  const { data: entries, isLoading } = usePowerSyncQuery<PlanEntryRow>(planQueryFor(plan), [
    days[0],
    days[6],
  ])
  const { data: recipes } = usePowerSyncQuery<RecipeListRow>(RECIPES_QUERY)
  const { data: products } = usePowerSyncQuery<ProductRow>(PRODUCTS_QUERY)
  const { data: units } = usePowerSyncQuery<UnitOption>(UNITS_QUERY)
  const { data: namedUnits } = usePowerSyncQuery<NamedUnit>(NAMED_UNITS_ALL_QUERY)

  // A product's own units first, then the standard ones.
  const unitsFor = (productId: string) => [
    ...namedUnits
      .filter((u) => u.product_id === productId)
      .map((u) => ({ value: u.id, label: u.name })),
    ...units.map((u) => ({ value: u.id, label: u.abbreviation || u.name })),
  ]

  const toastNode = toast ? (
    <Toast
      key={toast.id}
      icon="✱"
      message={toast.message}
      duration={5000}
      onDismiss={() => setToast((now) => (now === toast ? null : now))}
      action={{
        label: "Undo",
        onPress: () => {
          toast.undo()
          setToast(null)
        },
      }}
    />
  ) : null

  return (
    <>
      {editingSlots ? (
        <MealSlotSettings
          slots={slots}
          sharedHousehold={shared}
          onBack={() => {
            setEditingSlots(false)
            setToast(null)
          }}
          onRename={(slot, name) => renameSlot(db, slot.id, name, slots)}
          onMove={(slot, before) => placeSlot(db, slots, slot.id, before)}
          onAdd={(name) => addSlot(db, name, slots)}
          onRemove={async (slot) => {
            const undo = await removeSlot(db, slot.id)
            show(`Removed ${slot.name}`, undo)
          }}
          toast={toastNode}
        />
      ) : (
        <MealPlanView
          recipes={recipes}
          products={products}
          unitsFor={unitsFor}
          view={view}
          onViewChange={setView}
          date={date}
          today={today}
          onDateChange={(next) => navigate({ search: { date: next }, replace: true })}
          plan={shared ? plan : undefined}
          onPlanChange={setTab}
          entries={entries}
          slots={slots}
          loading={isLoading}
          onAdd={(place, form) =>
            addPlanEntry(db, { ...place, plan, userId: session?.user.id ?? "" }, form)
          }
          onMove={async (entry, spot) => {
            const back = spotOf(entry, entries, slots)
            await placePlanEntry(db, entry, spot, slots)
            const name = entry.display_name
            const undo = () => placePlanEntry(db, entry, back, slots)
            if (spot.date !== entry.date) {
              const day = spot.date === today ? "today" : planDateLabel(spot.date)
              show(`Moved ${name} to ${day}`, undo)
            } else if ((spot.slot?.id ?? null) !== (back.slot?.id ?? null)) {
              show(`Moved ${name} to ${spot.slot?.name ?? "Other"}`, undo)
            }
          }}
          onRemove={async (entry) => {
            const undo = await removePlanEntry(db, entry.id)
            show(`Removed ${entry.display_name}`, undo)
          }}
          onOpenEntry={(entry) => {
            if (entry.kind === "recipe" && entry.recipe_id) {
              navigate({ to: "/recipes/$recipeId", params: { recipeId: entry.recipe_id } })
            } else if (entry.kind === "product" && entry.product_id) {
              navigate({ to: "/inventory", search: { item: entry.product_id } })
            }
          }}
          onEditSlots={() => {
            setEditingSlots(true)
            setToast(null)
          }}
          toast={toastNode}
        />
      )}
    </>
  )
}
