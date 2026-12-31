import { semantics } from "@kitchen-manager/design-tokens"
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
import { useLocalSearchParams, useRouter } from "expo-router"
import { Sparkles } from "lucide-react-native"
import { useState } from "react"
import { StyleSheet, View } from "react-native"
import { MealPlanView, useMealPlanMode } from "../../components/MealPlanView"
import { MealSlotSettings } from "../../components/MealSlotSettings"
import { Toast } from "../../components/Toast"
import { useSession } from "../../lib/auth-client"

// The meal plan: John's MealPlanView and MealSlotSettings, wired to the local
// PowerSync database. Removing and moving can be undone from the toast.

type NamedUnit = { id: string; name: string; product_id: string }
const NAMED_UNITS_ALL_QUERY =
  "SELECT id, name, product_id FROM unit WHERE product_id IS NOT NULL ORDER BY lower(name)"

type Undoable = { id: number; message: string; undo: () => Promise<void> | void }

export default function MealPlan() {
  const db = usePowerSync()
  const router = useRouter()
  const { data: session } = useSession()
  const today = planDate()
  // ?date= opens that day (a product's page links here).
  const { date: dateParam } = useLocalSearchParams<{ date?: string }>()
  const [date, setDate] = useState(() =>
    dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : today,
  )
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
      icon={<Sparkles size={16} color={semantics.accent} />}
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
    <View style={styles.root}>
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
          onDateChange={setDate}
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
              router.push(`/recipes/${entry.recipe_id}`)
            } else if (entry.kind === "product" && entry.product_id) {
              router.push({ pathname: "/inventory", params: { item: entry.product_id } })
            }
          }}
          onEditSlots={() => {
            setEditingSlots(true)
            setToast(null)
          }}
          toast={toastNode}
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  root: { backgroundColor: semantics.background, flex: 1 },
})
