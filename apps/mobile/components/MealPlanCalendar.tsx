import { fontSizes, mobileFonts, primitives, semantics } from "@kitchen-manager/design-tokens"
import { ChevronLeft, ChevronRight } from "lucide-react-native"
import { useState } from "react"
import { Pressable, StyleSheet, Text, View } from "react-native"
import { Badge } from "./Badge"
import { IconButton, iconButtonIconColor } from "./IconButton"

export type PlannedMealEntry = {
  id: string
  slot: "Breakfast" | "Lunch" | "Dinner" | "Snack" | "Prep"
  recipeTitle: string
  prepDuration: string
  pantryReady?: boolean
}

export type MealPlanDayData = {
  day: number
  weekdayLabel: string
  meals: ReadonlyArray<PlannedMealEntry>
}

export type MealPlanCalendarProps = {
  monthLabel: string
  yearLabel: string
  // Number of leading blank cells before day 1 (Monday = 0).
  startOffset?: number
  days: ReadonlyArray<MealPlanDayData>
  defaultSelectedDay?: number
  onPrevMonth?: () => void
  onNextMonth?: () => void
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const

type Cell = { kind: "blank"; key: string } | { kind: "day"; key: string; entry: MealPlanDayData }

// RN has no CSS grid, so split the month into week rows of 7 and let each cell
// flex: 1 — avoids the rounding drift of percentage widths.
function toWeeks(startOffset: number, days: ReadonlyArray<MealPlanDayData>): Cell[][] {
  const cells: Cell[] = [
    ...Array.from({ length: startOffset }, (_, i) => ({
      kind: "blank" as const,
      key: `blank-${i}`,
    })),
    ...days.map((entry) => ({ kind: "day" as const, key: `day-${entry.day}`, entry })),
  ]
  const weeks: Cell[][] = []
  for (let i = 0; i < cells.length; i += 7) {
    const week = cells.slice(i, i + 7)
    while (week.length < 7) week.push({ kind: "blank", key: `tail-${i + week.length}` })
    weeks.push(week)
  }
  return weeks
}

export function MealPlanCalendar({
  monthLabel,
  yearLabel,
  startOffset = 3,
  days,
  defaultSelectedDay = 3,
  onPrevMonth,
  onNextMonth,
}: MealPlanCalendarProps) {
  const [selectedDay, setSelectedDay] = useState(defaultSelectedDay)
  const activeDayData = days.find((d) => d.day === selectedDay) ?? days[0]
  const weeks = toWeeks(startOffset, days)

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.month} accessibilityRole="header">
          {monthLabel} <Text style={styles.year}>{yearLabel}</Text>
        </Text>
        <View style={styles.navButtons}>
          <IconButton
            variant="white"
            size="sm"
            accessibilityLabel="Previous month"
            onPress={onPrevMonth}
          >
            <ChevronLeft size={18} color={iconButtonIconColor.white} />
          </IconButton>
          <IconButton
            variant="white"
            size="sm"
            accessibilityLabel="Next month"
            onPress={onNextMonth}
          >
            <ChevronRight size={18} color={iconButtonIconColor.white} />
          </IconButton>
        </View>
      </View>

      <View style={styles.grid}>
        <View style={styles.week}>
          {WEEKDAYS.map((day) => (
            <Text key={day} style={styles.weekday}>
              {day}
            </Text>
          ))}
        </View>
        {weeks.map((week) => (
          <View key={week[0]?.key} style={styles.week}>
            {week.map((cell) => {
              if (cell.kind === "blank") {
                return <View key={cell.key} style={styles.cellBlank} />
              }
              const { entry } = cell
              const active = entry.day === selectedDay
              const empty = entry.meals.length === 0
              const mealCount = entry.meals.length
              return (
                <Pressable
                  key={cell.key}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={`${entry.weekdayLabel} ${entry.day} ${monthLabel}, ${
                    mealCount === 0
                      ? "no meals planned"
                      : `${mealCount} ${mealCount === 1 ? "meal" : "meals"} planned`
                  }`}
                  onPress={() => setSelectedDay(entry.day)}
                  style={({ pressed }) => [
                    styles.cell,
                    active ? styles.cellActive : empty ? styles.cellEmpty : styles.cellFilled,
                    pressed && !active && styles.cellPressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.dayNumber,
                      active
                        ? styles.dayNumberActive
                        : empty
                          ? styles.dayNumberEmpty
                          : styles.dayNumberFilled,
                    ]}
                  >
                    {entry.day}
                  </Text>
                  <View style={styles.dots}>
                    {entry.meals.slice(0, 4).map((meal) => (
                      <View
                        key={meal.id}
                        style={[styles.dot, active ? styles.dotActive : styles.dotIdle]}
                      />
                    ))}
                  </View>
                </Pressable>
              )
            })}
          </View>
        ))}
      </View>

      {activeDayData ? (
        <View style={styles.detail}>
          <Text style={styles.detailTitle}>
            {activeDayData.weekdayLabel} {activeDayData.day} {monthLabel}
          </Text>
          {activeDayData.meals.length === 0 ? (
            <Text style={styles.emptyText}>
              No meals planned yet. Tap + to schedule a recipe from your cookbook.
            </Text>
          ) : (
            <View>
              {activeDayData.meals.map((meal, index) => (
                <View key={meal.id} style={[styles.mealRow, index > 0 && styles.mealRowDivider]}>
                  {/* Fixed-width slot column so recipe titles line up. */}
                  <View style={styles.slotColumn}>
                    <Badge variant="soft">{meal.slot}</Badge>
                  </View>
                  <Text style={styles.mealText}>
                    <Text style={styles.recipeTitle}>{meal.recipeTitle}</Text>
                    {meal.pantryReady ? <Text style={styles.pantryNote}> · In pantry</Text> : null}
                  </Text>
                  <Text style={styles.duration}>{meal.prepDuration}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: semantics.surface,
    borderColor: semantics.border,
    borderRadius: 24,
    borderWidth: 1,
    gap: 16,
    padding: 16,
    width: "100%",
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
  },
  month: {
    color: semantics.foreground,
    flexShrink: 1,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes.xl,
    letterSpacing: fontSizes.xl * -0.02,
  },
  year: {
    color: primitives.forest[700],
    fontFamily: mobileFonts.sansMedium,
    fontSize: fontSizes.md,
    fontVariant: ["tabular-nums"],
    letterSpacing: 0,
  },
  navButtons: { flexDirection: "row", gap: 6 },
  grid: { gap: 4 },
  week: { flexDirection: "row", gap: 4 },
  weekday: {
    color: primitives.forest[700],
    flex: 1,
    fontFamily: mobileFonts.sansMedium,
    fontSize: fontSizes["2xs"],
    paddingBottom: 4,
    textAlign: "center",
  },
  cellBlank: { flex: 1 },
  cell: {
    alignItems: "flex-start",
    borderRadius: 14,
    borderWidth: 1.5,
    flex: 1,
    justifyContent: "space-between",
    minHeight: 52,
    padding: 6,
  },
  cellActive: { backgroundColor: semantics.primary, borderColor: semantics.primary },
  cellEmpty: { backgroundColor: semantics.background, borderColor: semantics.border },
  cellFilled: { backgroundColor: semantics.inputBackground, borderColor: semantics.border },
  cellPressed: { borderColor: semantics.input },
  dayNumber: {
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.xs,
    fontVariant: ["tabular-nums"],
  },
  dayNumberActive: { color: semantics.accent },
  dayNumberEmpty: { color: primitives.forest[400] },
  dayNumberFilled: { color: semantics.foreground },
  dots: { flexDirection: "row", flexWrap: "wrap", gap: 2 },
  dot: { borderRadius: 999, height: 6, width: 6 },
  dotActive: { backgroundColor: semantics.accent },
  dotIdle: { backgroundColor: primitives.forest[400] },
  detail: {
    backgroundColor: semantics.inputBackground,
    borderColor: semantics.border,
    borderRadius: 20,
    borderWidth: 1,
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  detailTitle: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.base,
  },
  emptyText: {
    color: primitives.forest[700],
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
    paddingVertical: 4,
  },
  mealRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    minHeight: 52,
    paddingVertical: 10,
  },
  mealRowDivider: { borderTopColor: semantics.muted, borderTopWidth: 1 },
  slotColumn: { alignItems: "center", width: 80 },
  mealText: { flex: 1, fontSize: fontSizes.sm },
  recipeTitle: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.sm,
  },
  pantryNote: {
    color: primitives.forest[700],
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.xs,
  },
  duration: {
    color: primitives.forest[700],
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.xs,
    fontVariant: ["tabular-nums"],
  },
})
