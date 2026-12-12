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
  type PlanPlace,
  PRODUCTS_QUERY,
  type ProductRow,
  planDate,
  planQueryFor,
  RECIPES_QUERY,
  type RecipeListRow,
  UNITS_QUERY,
  type UnitOption,
} from "@kitchen-manager/powersync"
import { usePowerSync, useQuery as usePowerSyncQuery } from "@powersync/react"
import { Link } from "expo-router"
import { useState } from "react"
import {
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native"
import { Select } from "../../components/Select"
import { useSession } from "../../lib/auth-client"

// The meal plan, one day at a time: the day split into the household's meal
// slots plus "Other", with Add in each. Basic usability only; the designed
// version replaces it (see ClickUp "Meal plan 4").

type NamedUnit = { id: string; name: string; product_id: string }
const NAMED_UNITS_ALL_QUERY =
  "SELECT id, name, product_id FROM unit WHERE product_id IS NOT NULL ORDER BY lower(name)"

// "Monday 14 Dec". Calendar dates are shown in UTC, where "2026-12-14" is
// midnight on the 14th, never the evening before.
const dayLabel = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  })

export default function MealPlan() {
  const { data: session } = useSession()
  const today = planDate()
  const [date, setDate] = useState(today)
  const { data: size } = usePowerSyncQuery<{ people: number }>(HOUSEHOLD_SIZE_QUERY)
  const shared = (size[0]?.people ?? 1) > 1
  const [tab, setTab] = useState<Plan>("household")
  // With one person, the only plan is the household's.
  const plan: Plan = shared ? tab : "household"
  const { data: slots } = usePowerSyncQuery<MealSlotRow>(MEAL_SLOTS_QUERY)
  const { data: entries, isLoading } = usePowerSyncQuery<PlanEntryRow>(planQueryFor(plan), [
    date,
    date,
  ])
  const label = dayLabel(date)

  return (
    <KeyboardAvoidingView style={styles.root} behavior="padding">
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Link href="/" style={styles.back}>
          ← Just in Thyme
        </Link>
        <Text style={styles.title}>Meal plan</Text>

        {shared ? (
          <View style={styles.tabs} accessibilityRole="tablist">
            {(["household", "personal"] as const).map((p) => (
              <Pressable
                key={p}
                onPress={() => setTab(p)}
                accessibilityRole="tab"
                accessibilityState={{ selected: tab === p }}
                style={[styles.tab, tab === p && styles.tabOn]}
              >
                <Text style={[styles.tabText, tab === p && styles.tabTextOn]}>
                  {p === "household" ? "Household" : "Personal"}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        <View style={styles.dayNav}>
          <Pressable
            onPress={() => setDate(addDays(date, -1))}
            accessibilityRole="button"
            accessibilityLabel="Previous day"
            hitSlop={12}
          >
            <Text style={styles.arrow}>‹</Text>
          </Pressable>
          <View style={styles.dayTitle}>
            <Text style={styles.dayText} accessibilityRole="header">
              {label}
            </Text>
            {date === today ? (
              <Text style={styles.todayText}>Today</Text>
            ) : (
              <Pressable onPress={() => setDate(today)} accessibilityRole="button" hitSlop={8}>
                <Text style={styles.link}>Back to today</Text>
              </Pressable>
            )}
          </View>
          <Pressable
            onPress={() => setDate(addDays(date, 1))}
            accessibilityRole="button"
            accessibilityLabel="Next day"
            hitSlop={12}
          >
            <Text style={styles.arrow}>›</Text>
          </Pressable>
        </View>

        {isLoading ? (
          <Text style={styles.hint}>Loading…</Text>
        ) : (
          dayGroups(entries, slots).map((group) => (
            <Group
              key={`${plan}-${date}-${group.slot?.id ?? "other"}`}
              group={group}
              place={{ plan, userId: session?.user.id ?? "", date, slot: group.slot }}
            />
          ))
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

function Group({ group, place }: { group: DayGroup<PlanEntryRow>; place: PlanPlace }) {
  const db = usePowerSync()
  const [adding, setAdding] = useState(false)
  const where = group.label ?? "this day"
  return (
    <View style={styles.group}>
      {group.label ? (
        <Text style={styles.groupLabel} accessibilityRole="header">
          {group.label}
        </Text>
      ) : null}
      {group.entries.map((entry, index) => {
        const first = index === 0
        const last = index === group.entries.length - 1
        return (
          <View key={entry.id} style={styles.entry}>
            <EntryText entry={entry} />
            <View style={styles.entryActions}>
              <Pressable
                disabled={first}
                onPress={() => movePlanEntry(db, group.entries, index, -1)}
                accessibilityRole="button"
                accessibilityLabel={`Move ${entry.display_name} up`}
                hitSlop={8}
              >
                <Text style={[styles.action, first && styles.faint]}>↑</Text>
              </Pressable>
              <Pressable
                disabled={last}
                onPress={() => movePlanEntry(db, group.entries, index, 1)}
                accessibilityRole="button"
                accessibilityLabel={`Move ${entry.display_name} down`}
                hitSlop={8}
              >
                <Text style={[styles.action, last && styles.faint]}>↓</Text>
              </Pressable>
              <Pressable
                onPress={() => deletePlanEntry(db, entry.id)}
                accessibilityRole="button"
                accessibilityLabel={`Remove ${entry.display_name}`}
                hitSlop={8}
              >
                <Text style={styles.remove}>✕</Text>
              </Pressable>
            </View>
          </View>
        )
      })}
      {adding ? (
        <AddEntry place={place} onDone={() => setAdding(false)} />
      ) : (
        <Pressable
          onPress={() => setAdding(true)}
          accessibilityRole="button"
          accessibilityLabel={`Add to ${where}`}
        >
          <Text style={styles.add}>+ Add</Text>
        </Pressable>
      )}
    </View>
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
  const name =
    entry.kind === "recipe" && entry.recipe_id ? (
      <Link href={`/recipes/${entry.recipe_id}`} style={styles.entryName}>
        {entry.display_name}
      </Link>
    ) : (
      <Text style={[styles.entryName, entry.kind === "note" && styles.note]}>
        {entry.display_name}
      </Text>
    )
  return (
    <View style={styles.entryText}>
      {name}
      {detail ? <Text style={styles.hint}>{detail}</Text> : null}
    </View>
  )
}

const KINDS = [
  { value: "recipe", label: "Recipe" },
  { value: "product", label: "Product" },
  { value: "note", label: "Note" },
] as const

const NONE = "__none"

function AddEntry({ place, onDone }: { place: PlanPlace; onDone: () => void }) {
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

  async function save() {
    const problem = await addPlanEntry(db, place, form)
    setError(problem)
    if (!problem) onDone()
  }

  return (
    <View style={styles.form}>
      <View style={styles.kinds} accessibilityRole="radiogroup">
        {KINDS.map((k) => (
          <Pressable
            key={k.value}
            onPress={() => set(emptyPlanEntryForm(k.value))}
            accessibilityRole="radio"
            accessibilityState={{ checked: form.kind === k.value }}
            style={[styles.kind, form.kind === k.value && styles.kindOn]}
          >
            <Text style={[styles.kindText, form.kind === k.value && styles.tabTextOn]}>
              {k.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {form.kind === "recipe" ? (
        recipes.length === 0 ? (
          <Text style={styles.hint}>No recipes yet. Add one from Recipes.</Text>
        ) : (
          <>
            <Text style={styles.label}>Recipe</Text>
            <Select
              value={form.recipeId}
              onValueChange={(recipeId) => set({ recipeId, servings: "" })}
              options={recipes.map((r) => ({ value: r.id, label: r.title }))}
            />
            <Text style={styles.label}>Servings</Text>
            <TextInput
              style={styles.input}
              value={form.servings}
              onChangeText={(servings) => set({ servings })}
              keyboardType="number-pad"
              placeholder={recipe?.servings ? String(recipe.servings) : "Optional"}
              placeholderTextColor="#525252"
              accessibilityLabel="Servings"
            />
          </>
        )
      ) : form.kind === "product" ? (
        products.length === 0 ? (
          <Text style={styles.hint}>No products yet. Add one from Products.</Text>
        ) : (
          <>
            <Text style={styles.label}>Product</Text>
            <Select
              value={form.productId}
              onValueChange={(productId) => set({ productId, unitId: null })}
              options={products.map((p) => ({ value: p.id, label: p.name }))}
            />
            <View style={styles.row}>
              <View style={styles.half}>
                <Text style={styles.label}>Amount</Text>
                <TextInput
                  style={styles.input}
                  value={form.amount}
                  onChangeText={(amount) => set({ amount })}
                  keyboardType="numbers-and-punctuation"
                  placeholder="Optional"
                  placeholderTextColor="#525252"
                  accessibilityLabel="Amount"
                />
              </View>
              <View style={styles.half}>
                <Text style={styles.label}>Unit</Text>
                <Select
                  value={form.unitId ?? NONE}
                  onValueChange={(v) => set({ unitId: v === NONE ? null : v })}
                  options={[
                    { value: NONE, label: "None" },
                    ...namedUnits
                      .filter((u) => u.product_id === form.productId)
                      .map((u) => ({ value: u.id, label: u.name, note: "This product's unit" })),
                    ...units.map((u) => ({ value: u.id, label: u.abbreviation, note: u.name })),
                  ]}
                />
              </View>
            </View>
          </>
        )
      ) : (
        <>
          <Text style={styles.label}>Note</Text>
          <TextInput
            style={styles.input}
            value={form.text}
            onChangeText={(text) => set({ text })}
            placeholder="e.g. Leftovers, Eating out"
            placeholderTextColor="#525252"
            accessibilityLabel="Note"
            onSubmitEditing={save}
          />
        </>
      )}

      {error ? <Text style={styles.error}>{error}</Text> : null}
      <View style={styles.formActions}>
        <Pressable onPress={save} accessibilityRole="button" style={styles.primary}>
          <Text style={styles.primaryText}>Add</Text>
        </Pressable>
        <Pressable onPress={onDone} accessibilityRole="button" hitSlop={8}>
          <Text style={styles.muted}>Cancel</Text>
        </Pressable>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  root: { backgroundColor: "#0a0a0a", flex: 1 },
  scroll: { gap: 16, padding: 24, paddingTop: 72 },
  back: { color: "#737373", fontSize: 12, letterSpacing: 2, textTransform: "uppercase" },
  title: { color: "#e5e5e5", fontSize: 24, fontWeight: "600", marginTop: 4 },
  tabs: { flexDirection: "row", gap: 8 },
  tab: {
    borderColor: "#404040",
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  tabOn: { borderColor: "#0ea5e9" },
  tabText: { color: "#a3a3a3", fontSize: 14 },
  tabTextOn: { color: "#7dd3fc" },
  dayNav: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
  arrow: { color: "#a3a3a3", fontSize: 32, paddingHorizontal: 8 },
  dayTitle: { alignItems: "center", gap: 2 },
  dayText: { color: "#e5e5e5", fontSize: 17, fontWeight: "600" },
  todayText: { color: "#38bdf8", fontSize: 12 },
  link: { color: "#38bdf8", fontSize: 12 },
  hint: { color: "#737373", fontSize: 13 },
  group: { gap: 6 },
  groupLabel: {
    color: "#737373",
    fontSize: 12,
    letterSpacing: 1.5,
    textTransform: "uppercase",
  },
  entry: {
    alignItems: "center",
    backgroundColor: "#171717",
    borderColor: "#262626",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  entryText: { flex: 1, gap: 2 },
  entryName: { color: "#e5e5e5", fontSize: 15 },
  note: { color: "#d4d4d4", fontStyle: "italic" },
  entryActions: { flexDirection: "row", gap: 16 },
  action: { color: "#a3a3a3", fontSize: 15 },
  faint: { opacity: 0.3 },
  remove: { color: "#737373", fontSize: 15 },
  add: { color: "#38bdf8", fontSize: 14 },
  form: {
    borderColor: "#404040",
    borderRadius: 10,
    borderWidth: 1,
    gap: 8,
    padding: 12,
  },
  kinds: { flexDirection: "row", gap: 8 },
  kind: {
    borderColor: "#404040",
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  kindOn: { borderColor: "#0ea5e9" },
  kindText: { color: "#a3a3a3", fontSize: 13 },
  label: { color: "#a3a3a3", fontSize: 12 },
  input: {
    backgroundColor: "#0a0a0a",
    borderColor: "#404040",
    borderRadius: 8,
    borderWidth: 1,
    color: "#e5e5e5",
    fontSize: 15,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  row: { flexDirection: "row", gap: 8 },
  half: { flex: 1, gap: 6 },
  error: { color: "#f87171", fontSize: 13 },
  formActions: { alignItems: "center", flexDirection: "row", gap: 16, marginTop: 4 },
  primary: {
    backgroundColor: "#0ea5e9",
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  primaryText: { color: "#0a0a0a", fontSize: 14, fontWeight: "600" },
  muted: { color: "#a3a3a3", fontSize: 13 },
})
