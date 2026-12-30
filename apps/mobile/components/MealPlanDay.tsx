import { fontSizes, mobileFonts, primitives, semantics } from "@kitchen-manager/design-tokens"
import {
  type DayGroup,
  dayGroups,
  type MealSlotRow,
  mainEntry,
  type PlanEntryRow,
  planDateLabel,
  weekDates,
  weekStart,
} from "@kitchen-manager/powersync"
import { Plus } from "lucide-react-native"
import { Pressable, StyleSheet, Text, View } from "react-native"
import { Button } from "./Button"
import { type EntryActions, EntryRow } from "./MealPlanEntry"
import type { MealPlanNavProps } from "./MealPlanNav"

// RN mirror of apps/web/src/components/meal-plan-day.tsx — one day of the meal
// plan, meal by meal. The rest of the week is a strip of dates on phones
// (WeekStrip) and a list beside the day on tablets (WeekList).

type WeekProps = MealPlanNavProps & { entries: PlanEntryRow[]; slots: MealSlotRow[] }

export type DayMealsProps = EntryActions & {
  date: string
  today: string
  entries: PlanEntryRow[]
  slots: MealSlotRow[]
  // Asks to add something. `slot` is null for Other.
  onAddTo: (date: string, slot: MealSlotRow | null) => void
}

export function DayMeals({ date, today, entries, slots, onAddTo, ...actions }: DayMealsProps) {
  const groups = dayGroups(
    entries.filter((entry) => entry.date === date),
    slots,
  )
  return (
    <View style={styles.meals}>
      {groups.map((group) => {
        const filled = group.entries.length > 0
        // Other stays out of the way until something is in it.
        if (!group.slot && group.label && !filled) return null
        const where = [group.label, date === today ? "today" : planDateLabel(date)]
          .filter(Boolean)
          .join(", ")
        return (
          <View
            key={group.slot?.id ?? "other"}
            style={[styles.card, filled ? styles.cardFilled : styles.cardEmpty]}
          >
            <View style={styles.cardHead}>
              <Text
                accessibilityRole="header"
                style={[styles.cardTitle, !filled && styles.cardTitleEmpty]}
              >
                {group.label ?? (filled ? "Planned" : "Nothing planned")}
              </Text>
              <AddButton
                label="Add"
                accessibilityLabel={`Add to ${where}`}
                onPress={() => onAddTo(date, group.slot)}
              />
            </View>
            {group.entries.map((entry, index) => (
              <View key={entry.id} style={index > 0 && styles.divided}>
                <EntryRow entries={group.entries} index={index} {...actions} />
              </View>
            ))}
          </View>
        )
      })}
      {slots.length > 0 && groups[groups.length - 1]?.entries.length === 0 ? (
        <View style={styles.other}>
          <AddButton label="Add something else" onPress={() => onAddTo(date, null)} />
        </View>
      ) : null}
    </View>
  )
}

export function AddButton({
  label,
  accessibilityLabel,
  onPress,
}: {
  label: string
  accessibilityLabel?: string
  onPress: () => void
}) {
  return (
    <Button
      variant="ghost"
      size="sm"
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
    >
      <Plus size={16} color={semantics.primary} />
      <Text style={styles.addText}>{label}</Text>
    </Button>
  )
}

function useWeek({ date, entries, slots }: Pick<WeekProps, "date" | "entries" | "slots">) {
  return weekDates(weekStart(date)).map((day) => {
    const planned = entries.filter((entry) => entry.date === day)
    return { day, count: planned.length, groups: dayGroups(planned, slots) }
  })
}

const dayA11yLabel = (day: string, count: number) =>
  `${planDateLabel(day)}, ${count || "nothing"} planned`

export function WeekStrip({ date, today, onDateChange, entries, slots }: WeekProps) {
  return (
    <View accessibilityLabel="Days this week" style={styles.strip}>
      {useWeek({ date, entries, slots }).map(({ day, count }) => {
        const active = day === date
        return (
          <Pressable
            key={day}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            accessibilityLabel={dayA11yLabel(day, count)}
            onPress={() => onDateChange(day)}
            style={[
              styles.stripDay,
              active ? styles.dayActive : day === today && styles.stripToday,
            ]}
          >
            <Text style={[styles.weekday, active && styles.textActive]}>
              {planDateLabel(day, "weekday").slice(0, 2)}
            </Text>
            <Text style={[styles.stripNumber, active && styles.textActive]}>
              {planDateLabel(day, "number")}
            </Text>
            <View
              style={[styles.dot, count > 0 && (active ? styles.dotActive : styles.dotPlanned)]}
            />
          </Pressable>
        )
      })}
    </View>
  )
}

export function WeekList({ date, today, onDateChange, entries, slots }: WeekProps) {
  return (
    <View accessibilityLabel="Days this week" style={styles.list}>
      {useWeek({ date, entries, slots }).map(({ day, count, groups }) => {
        const active = day === date
        return (
          <Pressable
            key={day}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            accessibilityLabel={dayA11yLabel(day, count)}
            onPress={() => onDateChange(day)}
            style={({ pressed }) => [
              styles.listDay,
              active ? styles.dayActive : pressed && styles.listDayPressed,
            ]}
          >
            <View style={styles.listDate}>
              <Text style={[styles.weekday, active && styles.textActive]}>
                {day === today ? "Today" : planDateLabel(day, "weekday")}
              </Text>
              <Text style={[styles.listNumber, active && styles.textActive]}>
                {planDateLabel(day, "number")}
              </Text>
            </View>
            <ListSummary groups={groups} count={count} active={active} />
          </Pressable>
        )
      })}
    </View>
  )
}

function ListSummary({
  groups,
  count,
  active,
}: {
  groups: DayGroup<PlanEntryRow>[]
  count: number
  active: boolean
}) {
  return (
    <View style={styles.listText}>
      <Text
        numberOfLines={1}
        style={[styles.listName, !count && styles.listNone, active && styles.textActive]}
      >
        {mainEntry(groups)?.display_name ?? "Nothing planned"}
      </Text>
      {count > 1 ? (
        <Text style={[styles.listMore, active && styles.listMoreActive]}>and {count - 1} more</Text>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  addText: {
    color: semantics.primary,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.sm,
  },
  card: { borderRadius: 24, borderWidth: 1, paddingHorizontal: 16 },
  cardEmpty: { borderColor: semantics.input, borderStyle: "dashed", paddingVertical: 4 },
  cardFilled: {
    backgroundColor: semantics.surface,
    borderColor: semantics.border,
    paddingVertical: 10,
  },
  cardHead: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
    // Lines the button's text up with the menus below it.
    marginRight: -8,
    minHeight: 44,
  },
  cardTitle: {
    color: semantics.foreground,
    flexShrink: 1,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes.base,
  },
  cardTitleEmpty: { color: semantics.mutedForeground, fontFamily: mobileFonts.sansSemibold },
  dayActive: { backgroundColor: semantics.primary },
  divided: { borderTopColor: semantics.border, borderTopWidth: 1 },
  dot: { borderRadius: 999, height: 6, marginTop: 2, width: 6 },
  dotActive: { backgroundColor: semantics.accent },
  dotPlanned: { backgroundColor: primitives.forest[700] },
  list: { backgroundColor: semantics.muted, borderRadius: 24, gap: 4, padding: 8 },
  listDate: { alignItems: "center", width: 40 },
  listDay: {
    alignItems: "center",
    borderRadius: 16,
    flexDirection: "row",
    gap: 12,
    minHeight: 64,
    paddingHorizontal: 12,
  },
  listDayPressed: { backgroundColor: semantics.border },
  listMore: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.xs,
  },
  listMoreActive: { color: semantics.soft },
  listName: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.sm,
  },
  listNone: { color: semantics.mutedForeground, fontFamily: mobileFonts.sansRegular },
  listNumber: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes.lg,
    lineHeight: 24,
  },
  listText: { flex: 1 },
  meals: { gap: 12 },
  other: { alignItems: "flex-start" },
  strip: { flexDirection: "row", gap: 4 },
  stripDay: {
    alignItems: "center",
    borderRadius: 16,
    flex: 1,
    height: 60,
    justifyContent: "center",
  },
  stripNumber: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.base,
    lineHeight: 20,
  },
  stripToday: { backgroundColor: semantics.soft },
  textActive: { color: semantics.accent },
  weekday: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.xs,
  },
})
