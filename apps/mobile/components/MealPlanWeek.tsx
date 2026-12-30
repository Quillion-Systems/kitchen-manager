import { fontSizes, mobileFonts, primitives, semantics } from "@kitchen-manager/design-tokens"
import {
  dayGroups,
  type MealSlotRow,
  nextEmptySlot,
  type PlanEntryRow,
  planDateLabel,
  weekDates,
  weekStart,
} from "@kitchen-manager/powersync"
import { Plus } from "lucide-react-native"
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native"
import { DropZone } from "./DragArea"
import { IconButton, iconButtonIconColor } from "./IconButton"
import { AddButton } from "./MealPlanDay"
import { type EntryActions, EntryList } from "./MealPlanEntry"
import { dayZone, type EntryLanding, landsIn, mealZone } from "./mealPlanDrag"
import { useEaseRows } from "./motion"

// RN mirror of apps/web/src/components/meal-plan-week.tsx — the whole week: a
// list of days on phones, seven columns on a tablet on its side. Only meals
// with something in them show.

export type MealPlanWeekViewProps = EntryActions & {
  // Any day of the week shown.
  date: string
  today: string
  entries: PlanEntryRow[]
  slots: MealSlotRow[]
  // The entry being dragged.
  landing?: EntryLanding | null
  // Changes when one is dropped.
  settled?: string
  onOpenDay: (date: string) => void
  // Asks to add something to a day. `slot` is the suggested meal, its first
  // empty one; null is Other.
  onAddTo: (date: string, slot: MealSlotRow | null) => void
}

export const BOARD_WIDTH = 1000

export function MealPlanWeekView({
  date,
  today,
  entries,
  slots,
  landing = null,
  settled = "",
  onOpenDay,
  onAddTo,
  ...actions
}: MealPlanWeekViewProps) {
  const board = useWindowDimensions().width >= BOARD_WIDTH
  useEaseRows(
    entries.map((entry) => entry.id),
    `${date}|${settled}`,
  )
  const days = weekDates(weekStart(date)).map((day) => {
    const groups = dayGroups(
      entries.filter((entry) => entry.date === day),
      slots,
    )
    return {
      day,
      isToday: day === today,
      label: planDateLabel(day),
      weekday: day === today ? "Today" : planDateLabel(day, "weekday"),
      filled: groups.filter(
        (group) => group.entries.length > 0 || landsIn(landing, day, group.slot),
      ),
      add: () => onAddTo(day, nextEmptySlot(groups)),
    }
  })

  if (board) {
    return (
      <View style={styles.board}>
        {days.map(({ day, isToday, label, weekday, filled, add }) => (
          <DropZone
            key={day}
            id={dayZone(day)}
            style={[styles.column, isToday && styles.columnToday]}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Open ${label}`}
              onPress={() => onOpenDay(day)}
              style={({ pressed }) => [
                styles.columnHead,
                isToday ? styles.dateToday : pressed && styles.columnHeadPressed,
              ]}
            >
              <Text style={[styles.columnWeekday, isToday && styles.textToday]}>{weekday}</Text>
              <Text style={[styles.number, isToday && styles.textToday]}>
                {planDateLabel(day, "number")}
              </Text>
            </Pressable>
            {filled.map((group) => (
              <DropZone
                key={group.slot?.id ?? "other"}
                id={mealZone(day, group.slot)}
                style={styles.columnMeal}
              >
                {group.label ? (
                  <Text accessibilityRole="header" style={styles.columnLabel}>
                    {group.label}
                  </Text>
                ) : null}
                <EntryList
                  block
                  zone={mealZone(day, group.slot)}
                  entries={group.entries}
                  landing={landsIn(landing, day, group.slot) ? landing : null}
                  {...actions}
                />
              </DropZone>
            ))}
            <View style={styles.columnAdd}>
              <AddButton label="Add" accessibilityLabel={`Add to ${label}`} onPress={add} />
            </View>
          </DropZone>
        ))}
      </View>
    )
  }

  return (
    <View style={styles.list}>
      {days.map(({ day, isToday, label, weekday, filled, add }) => (
        <View key={day} style={[styles.card, isToday && styles.cardToday]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Open ${label}`}
            accessibilityValue={{
              text:
                filled.flatMap((g) => g.entries.map((e) => e.display_name)).join(", ") ||
                "Nothing planned",
            }}
            onPress={() => onOpenDay(day)}
            style={({ pressed }) => [styles.open, pressed && styles.pressed]}
          >
            <View style={[styles.date, isToday && styles.dateToday]}>
              <Text style={[styles.weekday, isToday && styles.textToday]}>{weekday}</Text>
              <Text style={[styles.number, isToday && styles.textToday]}>
                {planDateLabel(day, "number")}
              </Text>
            </View>
            <View style={styles.meals}>
              {filled.map((group) => (
                <View key={group.slot?.id ?? "other"} style={styles.meal}>
                  {group.label ? <Text style={styles.label}>{group.label}</Text> : null}
                  {group.entries.map((entry) => (
                    <Text key={entry.id} style={styles.name}>
                      {entry.display_name}
                    </Text>
                  ))}
                </View>
              ))}
              {filled.length ? null : <Text style={styles.nothing}>Nothing planned</Text>}
            </View>
          </Pressable>
          <View style={styles.add}>
            <IconButton variant="ghost" accessibilityLabel={`Add to ${label}`} onPress={add}>
              <Plus size={20} color={iconButtonIconColor.ghost} />
            </IconButton>
          </View>
        </View>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  add: { marginTop: 20 },
  board: { alignItems: "stretch", flexDirection: "row", gap: 8 },
  card: {
    alignItems: "flex-start",
    backgroundColor: semantics.surface,
    borderColor: semantics.border,
    borderRadius: 24,
    borderWidth: 1,
    flexDirection: "row",
    paddingRight: 4,
  },
  // A margin of -1 keeps the thicker outline from pushing the card's text in.
  cardToday: { borderColor: semantics.primary, borderWidth: 2, margin: -1 },
  column: {
    backgroundColor: semantics.muted,
    borderColor: semantics.muted,
    borderRadius: 24,
    borderWidth: 2,
    flex: 1,
    gap: 20,
    minHeight: 540,
    padding: 6,
  },
  columnAdd: { alignItems: "center", marginTop: "auto" },
  columnHead: {
    alignItems: "center",
    borderRadius: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 44,
    paddingHorizontal: 10,
  },
  columnHeadPressed: { backgroundColor: semantics.soft },
  columnLabel: {
    color: primitives.forest[700],
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.xs,
    paddingHorizontal: 4,
  },
  columnMeal: { gap: 8 },
  columnToday: { backgroundColor: semantics.surface, borderColor: semantics.primary },
  columnWeekday: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.sm,
  },
  date: { alignItems: "center", borderRadius: 16, paddingVertical: 6, width: 56 },
  dateToday: { backgroundColor: semantics.primary },
  label: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansMedium,
    fontSize: fontSizes.sm,
  },
  list: { gap: 16 },
  meal: { gap: 6 },
  meals: { alignSelf: "center", flex: 1, gap: 20, paddingVertical: 4 },
  name: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.base,
    lineHeight: 22,
  },
  nothing: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.base,
  },
  number: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes.xl,
    lineHeight: 28,
  },
  open: {
    alignItems: "flex-start",
    flex: 1,
    flexDirection: "row",
    gap: 16,
    minHeight: 88,
    paddingLeft: 16,
    paddingVertical: 16,
  },
  pressed: { opacity: 0.6 },
  textToday: { color: semantics.accent },
  weekday: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.xs,
  },
})
