import { fontSizes, mobileFonts, semantics } from "@kitchen-manager/design-tokens"
import {
  emptyPlanEntryForm,
  MEAL_PLAN_LIMITS,
  type MealSlotRow,
  type PlanEntryForm,
  planEntryProblem,
} from "@kitchen-manager/powersync"
import { useState } from "react"
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native"
import { Button } from "./Button"
import { Chip } from "./Chip"
import { Field } from "./Field"
import { ENTRY_ICONS } from "./MealPlanEntry"
import { SearchBar } from "./SearchBar"
import { SegmentedControl } from "./SegmentedControl"
import { Select, type SelectOption } from "./Select"
import { Stepper } from "./Stepper"

// RN mirror of apps/web/src/components/meal-plan-add.tsx — puts something on
// the meal plan: a recipe, a product or a note, then its details. Made to sit
// in a Sheet.

export type MealPlanChoices = {
  recipes: ReadonlyArray<{ id: string; title: string; servings: number | null }>
  products: ReadonlyArray<{ id: string; name: string }>
  // The units a product can be planned in.
  unitsFor: (productId: string) => SelectOption[]
}

export type MealPlanAddProps = MealPlanChoices & {
  slots: MealSlotRow[]
  // Where it goes; null is Other, or the whole day in a household with no slots.
  slot: MealSlotRow | null
  // Offers the choice of meal, for adding to a day rather than to one meal.
  askSlot?: boolean
  // Saves it. Resolve with a problem to show, or nothing when it's saved.
  onAdd: (slot: MealSlotRow | null, form: PlanEntryForm) => AddResult | Promise<AddResult>
}

// biome-ignore lint/suspicious/noConfusingVoidType: lets a plain callback that returns nothing be passed.
export type AddResult = string | null | void

const KINDS: { value: PlanEntryForm["kind"]; label: string }[] = [
  { value: "recipe", label: "Recipe" },
  { value: "product", label: "Product" },
  { value: "note", label: "Note" },
]
const NO_UNIT = ""

export function MealPlanAdd({
  recipes,
  products,
  unitsFor,
  slots,
  slot: initialSlot,
  askSlot = false,
  onAdd,
}: MealPlanAddProps) {
  const [slot, setSlot] = useState(initialSlot)
  const [form, setForm] = useState(() => emptyPlanEntryForm())
  const [search, setSearch] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const set = (changes: Partial<PlanEntryForm>) => {
    setForm({ ...form, ...changes })
    setError(null)
  }
  const start = (kind: PlanEntryForm["kind"], text = "") => {
    setForm({ ...emptyPlanEntryForm(kind), text })
    setSearch("")
    setError(null)
  }

  const { kind } = form
  const options =
    kind === "recipe"
      ? recipes.map((r) => ({ id: r.id, name: r.title, servings: r.servings }))
      : products.map((p) => ({ id: p.id, name: p.name, servings: null }))
  const pickedId = kind === "recipe" ? form.recipeId : form.productId
  const picked = kind === "note" ? null : options.find((option) => option.id === pickedId)
  const query = search.trim()
  const matches = options.filter((o) => o.name.toLowerCase().includes(query.toLowerCase()))
  const servings = Number(form.servings) || 1
  const Icon = ENTRY_ICONS[kind]

  async function submit() {
    const problem = planEntryProblem(form)
    if (problem) return setError(problem)
    setSaving(true)
    try {
      setError((await onAdd(slot, form)) ?? null)
    } finally {
      setSaving(false)
    }
  }

  return (
    <View style={styles.root}>
      {askSlot && slots.length ? (
        <View style={styles.field}>
          <Text style={styles.label}>Meal</Text>
          <View style={styles.chips}>
            {[...slots, null].map((s) => (
              <Chip
                key={s?.id ?? "other"}
                selected={slot?.id === s?.id}
                onToggle={() => setSlot(s)}
              >
                {s?.name ?? "Other"}
              </Chip>
            ))}
          </View>
        </View>
      ) : null}

      <SegmentedControl value={kind} options={KINDS} onValueChange={(next) => start(next)} />

      {kind === "note" || picked ? (
        <>
          {picked ? (
            <View style={styles.picked}>
              <Icon size={20} color={semantics.primary} />
              <Text style={styles.pickedName}>{picked.name}</Text>
              <Button variant="ghost" size="sm" onPress={() => start(kind)}>
                Change
              </Button>
            </View>
          ) : null}

          {kind === "recipe" ? (
            <View style={styles.servings}>
              <Text accessibilityLiveRegion="polite" style={styles.servingsText}>
                <Text style={styles.servingsNumber}>{servings}</Text>{" "}
                {servings === 1 ? "serving" : "servings"}
              </Text>
              <Stepper
                value={servings}
                max={MEAL_PLAN_LIMITS.servings}
                onChange={(n) => set({ servings: String(n) })}
                decrementLabel="Fewer servings"
                incrementLabel="More servings"
                style={styles.stepper}
              />
            </View>
          ) : kind === "product" ? (
            <View style={styles.amount}>
              <View style={styles.half}>
                <Field
                  label="Amount (optional)"
                  keyboardType="numbers-and-punctuation"
                  value={form.amount}
                  error={error}
                  onChangeText={(amount) => set({ amount })}
                />
              </View>
              <View style={[styles.half, styles.field]}>
                <Text style={styles.label}>Unit</Text>
                <Select
                  value={form.unitId ?? NO_UNIT}
                  onValueChange={(id) => set({ unitId: id === NO_UNIT ? null : id })}
                  options={[
                    { value: NO_UNIT, label: "No unit" },
                    ...(form.productId ? unitsFor(form.productId) : []),
                  ]}
                />
              </View>
            </View>
          ) : (
            <Field
              label="Note"
              maxLength={MEAL_PLAN_LIMITS.name}
              value={form.text}
              error={error}
              hint="For example, Leftovers or Eating out"
              onChangeText={(text) => set({ text })}
              returnKeyType="done"
            />
          )}
          {error && kind === "recipe" ? (
            <Text accessibilityRole="alert" style={styles.error}>
              {error}
            </Text>
          ) : null}
          <Button
            loading={saving}
            disabled={kind === "note" && !form.text.trim()}
            onPress={submit}
          >{`Add to ${slot?.name ?? (slots.length ? "Other" : "the day")}`}</Button>
        </>
      ) : (
        <View style={styles.field}>
          <SearchBar
            value={search}
            onValueChange={setSearch}
            placeholder={`Search your ${kind}s`}
          />
          {/* A set height, so the sheet doesn't jump about while typing. */}
          <ScrollView
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
            style={styles.options}
          >
            {matches.map((option) => (
              <Pressable
                key={option.id}
                accessibilityRole="button"
                onPress={() =>
                  set(
                    kind === "recipe"
                      ? { recipeId: option.id, servings: String(option.servings ?? 1) }
                      : { productId: option.id },
                  )
                }
                style={({ pressed }) => [styles.option, pressed && styles.optionPressed]}
              >
                <Text style={styles.optionName}>{option.name}</Text>
                {option.servings ? (
                  <Text style={styles.quiet}>Serves {option.servings}</Text>
                ) : null}
              </Pressable>
            ))}
            {matches.length ? null : (
              <View style={styles.none}>
                <Text style={styles.quiet}>
                  {query ? `No ${kind}s match “${query}”.` : `You have no ${kind}s yet.`}
                </Text>
                <Button variant="soft" size="sm" onPress={() => start("note", query)}>
                  {query ? "Add it as a note" : "Add a note instead"}
                </Button>
              </View>
            )}
          </ScrollView>
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  amount: { alignItems: "flex-start", flexDirection: "row", gap: 12 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  error: {
    color: semantics.destructive,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
  },
  field: { gap: 8 },
  half: { flex: 1 },
  label: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansMedium,
    fontSize: fontSizes.sm,
  },
  none: { alignItems: "flex-start", gap: 8, padding: 12 },
  option: {
    alignItems: "center",
    borderRadius: 12,
    flexDirection: "row",
    gap: 12,
    minHeight: 48,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  optionName: {
    color: semantics.foreground,
    flex: 1,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.base,
  },
  optionPressed: { backgroundColor: semantics.muted },
  options: { height: 240 },
  picked: {
    alignItems: "center",
    backgroundColor: semantics.soft,
    borderRadius: 16,
    flexDirection: "row",
    gap: 12,
    minHeight: 60,
    paddingLeft: 16,
    paddingRight: 8,
    paddingVertical: 8,
  },
  pickedName: {
    color: semantics.foreground,
    flex: 1,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.base,
  },
  quiet: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
  },
  root: { gap: 16 },
  servings: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 52,
  },
  servingsNumber: { fontFamily: mobileFonts.sansBold },
  servingsText: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.base,
  },
  // Room for each button's wider touch area.
  stepper: { gap: 12 },
})
