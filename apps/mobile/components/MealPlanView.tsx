import { fontSizes, mobileFonts, semantics } from "@kitchen-manager/design-tokens"
import {
  type MealSlotRow,
  type Plan,
  type PlanEntryForm,
  type PlanEntryRow,
  planDateLabel,
} from "@kitchen-manager/powersync"
import * as SecureStore from "expo-secure-store"
import { Settings2 } from "lucide-react-native"
import { type ReactNode, useState } from "react"
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native"
import { IconButton, iconButtonIconColor } from "./IconButton"
import { type AddResult, MealPlanAdd, type MealPlanChoices } from "./MealPlanAdd"
import { DayMeals, WeekList, WeekStrip } from "./MealPlanDay"
import type { EntryActions } from "./MealPlanEntry"
import { DayNav, WeekNav } from "./MealPlanNav"
import { MealPlanWeekView } from "./MealPlanWeek"
import { SegmentedControl } from "./SegmentedControl"
import { Sheet } from "./Sheet"
import { Tabs } from "./Tabs"

// RN mirror of apps/web/src/components/meal-plan-view.tsx — the Meal plan
// screen, a day or a week at a time. It takes the rows of `planQueryFor` and
// MEAL_SLOTS_QUERY as they are, and its callbacks line up with addPlanEntry,
// movePlanEntry and deletePlanEntry.
//
// It fills its parent and scrolls by itself, so don't put it in a ScrollView.

export type MealPlanMode = "day" | "week"

export type MealPlanViewProps = EntryActions &
  MealPlanChoices & {
    view: MealPlanMode
    onViewChange: (view: MealPlanMode) => void
    // The day shown, or a day of the week shown.
    date: string
    today: string
    onDateChange: (date: string) => void
    // The Household and Personal tabs. Leave out while the household is one
    // person: there's only one plan then.
    plan?: Plan
    onPlanChange?: (plan: Plan) => void
    // Entries of the shown plan, for the whole week around `date`.
    entries: PlanEntryRow[]
    slots: MealSlotRow[]
    loading?: boolean
    onAdd: (
      place: { date: string; slot: MealSlotRow | null },
      form: PlanEntryForm,
    ) => AddResult | Promise<AddResult>
    onEditSlots: () => void
    // A Toast, floated above everything else, e.g. Undo after removing.
    toast?: ReactNode
  }

type Adding = { date: string; slot: MealSlotRow | null; askSlot: boolean }

const PLANS = [
  { value: "household", label: "Household" },
  { value: "personal", label: "Personal" },
]
// From here a day has the week's list beside it.
const WIDE_WIDTH = 768

export function MealPlanView({
  view,
  onViewChange,
  date,
  today,
  onDateChange,
  plan,
  onPlanChange,
  entries,
  slots,
  loading = false,
  recipes,
  products,
  unitsFor,
  onAdd,
  onEditSlots,
  toast,
  ...actions
}: MealPlanViewProps) {
  const { width } = useWindowDimensions()
  const wide = width >= WIDE_WIDTH
  const [adding, setAdding] = useState<Adding | null>(null)
  const nav = { date, today, onDateChange }
  const shared = { ...actions, date, today, entries, slots }

  return (
    <View style={styles.root}>
      {/* The second child, the dates, stays in view while the rest scrolls. */}
      <ScrollView
        stickyHeaderIndices={[1]}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.scroll, wide && styles.scrollWide]}
      >
        <View style={styles.header}>
          <View style={styles.titleLine}>
            <Text
              accessibilityRole="header"
              numberOfLines={1}
              style={[styles.title, width < 380 && styles.titleNarrow]}
            >
              Meal plan
            </Text>
            <View style={wide ? styles.switchWide : styles.switch}>
              <SegmentedControl
                value={view}
                onValueChange={onViewChange}
                options={[
                  { value: "day", label: "Day" },
                  { value: "week", label: "Week" },
                ]}
              />
            </View>
            <IconButton variant="white" accessibilityLabel="Edit meal slots" onPress={onEditSlots}>
              <Settings2 size={20} color={iconButtonIconColor.white} />
            </IconButton>
          </View>
          {plan ? (
            <Tabs
              value={plan}
              onValueChange={(value) => onPlanChange?.(value as Plan)}
              options={PLANS}
            />
          ) : null}
        </View>

        <View style={styles.dates}>
          {view === "week" || wide ? <WeekNav {...nav} /> : <DayNav {...nav} />}
          {view === "day" && !wide ? <WeekStrip {...nav} entries={entries} slots={slots} /> : null}
        </View>

        {loading ? (
          <ActivityIndicator
            accessibilityLabel="Loading your meal plan"
            color={semantics.primary}
            style={styles.loading}
          />
        ) : view === "week" ? (
          <MealPlanWeekView
            {...shared}
            onOpenDay={(day) => {
              onDateChange(day)
              onViewChange("day")
            }}
            onAddTo={(day, slot) => setAdding({ date: day, slot, askSlot: true })}
          />
        ) : (
          <View style={wide && styles.columns}>
            <View style={wide && styles.day}>
              {wide ? (
                <Text accessibilityRole="header" style={styles.dayTitle}>
                  {date === today ? "Today" : planDateLabel(date, "day")}{" "}
                  <Text style={styles.dayDate}>
                    {planDateLabel(date, date === today ? "short" : "monthDay")}
                  </Text>
                </Text>
              ) : null}
              <DayMeals
                {...shared}
                onAddTo={(day, slot) => setAdding({ date: day, slot, askSlot: false })}
              />
            </View>
            {wide ? (
              <View style={styles.side}>
                <WeekList {...nav} entries={entries} slots={slots} />
              </View>
            ) : null}
          </View>
        )}
      </ScrollView>

      <Sheet
        open={adding !== null}
        title={
          adding?.askSlot || !slots.length
            ? "Add to plan"
            : `Add to ${adding?.slot?.name ?? "Other"}`
        }
        description={
          adding
            ? `${adding.date === today ? "Today, " : ""}${planDateLabel(adding.date)}`
            : undefined
        }
        onClose={() => setAdding(null)}
      >
        {adding ? (
          <MealPlanAdd
            recipes={recipes}
            products={products}
            unitsFor={unitsFor}
            slots={slots}
            slot={adding.slot}
            askSlot={adding.askSlot}
            onAdd={async (slot, form) => {
              const problem = await onAdd({ date: adding.date, slot }, form)
              if (problem) return problem
              setAdding(null)
            }}
          />
        ) : null}
      </Sheet>

      {toast ? (
        <View pointerEvents="box-none" style={styles.toast}>
          {toast}
        </View>
      ) : null}
    </View>
  )
}

const VIEW_KEY = "meal-plan-view"

// Day or Week, whichever was used last on this device. Starts on Day.
export function useMealPlanMode(): [MealPlanMode, (view: MealPlanMode) => void] {
  const [view, setView] = useState<MealPlanMode>(() =>
    SecureStore.getItem(VIEW_KEY) === "week" ? "week" : "day",
  )
  return [
    view,
    (next) => {
      setView(next)
      SecureStore.setItem(VIEW_KEY, next)
    },
  ]
}

const styles = StyleSheet.create({
  columns: { alignItems: "flex-start", flexDirection: "row", gap: 24 },
  // The page's own colour, so cards scroll out of sight behind it.
  dates: {
    backgroundColor: semantics.background,
    gap: 16,
    marginHorizontal: -16,
    paddingBottom: 12,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  day: { flex: 1, gap: 16 },
  dayDate: { color: semantics.mutedForeground, fontFamily: mobileFonts.sansMedium },
  dayTitle: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes["2xl"],
    letterSpacing: fontSizes["2xl"] * -0.02,
  },
  header: { gap: 12, paddingBottom: 8 },
  loading: { marginTop: 48 },
  root: { backgroundColor: semantics.background, flex: 1 },
  // The bottom is clear of the toast.
  scroll: { padding: 16, paddingBottom: 96 },
  scrollWide: { alignSelf: "center", maxWidth: 1280, width: "100%" },
  side: { width: 280 },
  switch: { width: 136 },
  switchWide: { width: 176 },
  title: {
    color: semantics.foreground,
    flex: 1,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes["2xl"],
    letterSpacing: fontSizes["2xl"] * -0.02,
  },
  titleLine: { alignItems: "center", flexDirection: "row", gap: 12, minHeight: 52 },
  titleNarrow: { fontSize: fontSizes.lg },
  toast: { alignItems: "center", bottom: 16, left: 12, position: "absolute", right: 12 },
})
