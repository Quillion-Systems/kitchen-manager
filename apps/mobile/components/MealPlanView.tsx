import { fontSizes, mobileFonts, semantics } from "@kitchen-manager/design-tokens"
import {
  addDays,
  type MealSlotRow,
  type Plan,
  type PlanEntryForm,
  type PlanEntryRow,
  type PlanSpot,
  planDateLabel,
  slotFor,
} from "@kitchen-manager/powersync"
import * as SecureStore from "expo-secure-store"
import { Settings2 } from "lucide-react-native"
import { type ReactNode, useState } from "react"
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native"
import { DragArea } from "./DragArea"
import { IconButton, iconButtonIconColor } from "./IconButton"
import { type AddResult, MealPlanAdd, type MealPlanChoices } from "./MealPlanAdd"
import { DayMeals, WeekList, WeekStrip } from "./MealPlanDay"
import { type EntryActions, EntryBlock, EntryRow } from "./MealPlanEntry"
import { MealPlanLoading } from "./MealPlanLoading"
import { DayNav, JumpLink, WeekNav } from "./MealPlanNav"
import { MealPlanWeekView } from "./MealPlanWeek"
import { useEntryDrag } from "./mealPlanDrag"
import { SegmentedControl } from "./SegmentedControl"
import { Sheet } from "./Sheet"
import { Tabs } from "./Tabs"
import { ToastArea } from "./ToastArea"

// RN mirror of apps/web/src/components/meal-plan-view.tsx — the Meal plan
// screen, a day or a week at a time. It takes the rows of `planQueryFor` and
// MEAL_SLOTS_QUERY as they are, and its callbacks line up with addPlanEntry,
// placePlanEntry and deletePlanEntry.
//
// It fills its parent and scrolls by itself, so don't put it in a ScrollView.

export type MealPlanMode = "day" | "week"

export type MealPlanViewProps = Pick<EntryActions, "onRemove" | "onOpenEntry"> &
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
    // Moves an entry to any meal of any day: dragged there, or sent to the next
    // day from its menu.
    onMove: (entry: PlanEntryRow, spot: PlanSpot) => void
    onEditSlots: () => void
    // A Toast, floated above everything else, e.g. Undo after removing. Give it a
    // `key` that changes with each message, so its countdown starts again.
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
  onMove,
  onRemove,
  onOpenEntry,
  onEditSlots,
  toast,
}: MealPlanViewProps) {
  const { width } = useWindowDimensions()
  const wide = width >= WIDE_WIDTH
  const [adding, setAdding] = useState<Adding | null>(null)
  const nav = { date, today, onDateChange }
  const drag = useEntryDrag(entries, slots, onMove)
  const slotOf = (entry: PlanEntryRow) => {
    const id = slotFor(entry, slots)
    return slots.find((slot) => slot.id === id) ?? null
  }
  const actions: EntryActions = {
    onRemove,
    onOpenEntry,
    onNextDay: (entry) =>
      onMove(entry, { date: addDays(entry.date, 1), slot: slotOf(entry), before: null }),
    onStep: (meal, index, delta) => {
      const entry = meal[index]
      if (!entry || !meal[index + delta]) return
      const before = meal[delta === -1 ? index - 1 : index + 2]?.id ?? null
      onMove(entry, { date: entry.date, slot: slotOf(entry), before })
    },
  }
  const place = { entries: drag.entries, landing: drag.landing, slots }
  const shared = { ...actions, ...place, date, today, settled: drag.settled }

  return (
    <DragArea
      host={drag.host}
      style={styles.root}
      renderGhost={(id) => {
        const entry = entries.filter((e) => e.id === id)
        const Entry = view === "week" ? EntryBlock : EntryRow
        return <Entry entries={entry} index={0} {...actions} />
      }}
    >
      {/* The second child, the dates, stays in view while the rest scrolls. */}
      <ScrollView
        {...drag.scroll}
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
          {view === "week" || wide ? (
            <WeekNav {...nav} back={view === "week"} />
          ) : (
            <DayNav {...nav} />
          )}
          {view === "day" && !wide ? <WeekStrip {...nav} {...place} /> : null}
        </View>

        {loading ? (
          <MealPlanLoading view={view} />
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
                <View style={styles.dayLine}>
                  <Text accessibilityRole="header" style={styles.dayTitle}>
                    {date === today ? "Today" : planDateLabel(date, "day")}{" "}
                    <Text style={styles.dayDate}>
                      {planDateLabel(date, date === today ? "short" : "monthDay")}
                    </Text>
                  </Text>
                  {date === today ? null : (
                    <JumpLink label="Back to today" onPress={() => onDateChange(today)} />
                  )}
                </View>
              ) : null}
              <DayMeals
                {...shared}
                onAddTo={(day, slot) => setAdding({ date: day, slot, askSlot: false })}
              />
            </View>
            {wide ? (
              <View style={styles.side}>
                <WeekList {...nav} {...place} />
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

      <ToastArea>{toast}</ToastArea>
    </DragArea>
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
  dayLine: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
    minHeight: 44,
  },
  dayTitle: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes["2xl"],
    letterSpacing: fontSizes["2xl"] * -0.02,
  },
  header: { gap: 12, paddingBottom: 8 },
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
})
