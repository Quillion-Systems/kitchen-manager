import { semantics } from "@kitchen-manager/design-tokens"
import { StyleSheet, useWindowDimensions, View } from "react-native"
import { usePhone } from "./layout"
import { BOARD_WIDTH } from "./MealPlanWeek"
import { Loading, Skeleton } from "./Skeleton"

// RN mirror of apps/web/src/components/meal-plan-loading.tsx — the meal plan
// before its entries arrive, in the shapes of the day and week views. The title,
// tabs and dates above it are there from the start.

const WIDTHS = [112, 160, 128, 96, 144]
const DAYS = [0, 1, 2, 3, 4, 5, 6]
// How wide each entry that stands in is, meal by meal.
const MEALS = [
  { id: "a", entries: [112, 160] },
  { id: "b", entries: [144] },
  { id: "c", entries: [160, 96] },
  { id: "d", entries: [] },
]

export function MealPlanLoading({ view }: { view: "day" | "week" }) {
  const phone = usePhone()
  const board = useWindowDimensions().width >= BOARD_WIDTH
  if (view === "week") {
    return (
      <Loading>
        <View style={board ? styles.board : styles.list}>
          {DAYS.map((day) => (
            <View key={day} style={board ? styles.column : styles.day}>
              <Skeleton style={board ? styles.columnHead : styles.date} />
              <Skeleton
                style={board ? styles.columnEntry : { height: 16, width: WIDTHS[day % 5] }}
              />
            </View>
          ))}
        </View>
      </Loading>
    )
  }
  return (
    <Loading>
      <View style={phone ? null : styles.columns}>
        <View style={[styles.meals, !phone && styles.fill]}>
          {MEALS.map(({ id, entries }) => (
            <View key={id} style={[styles.meal, !entries.length && styles.mealEmpty]}>
              <View style={styles.mealHead}>
                <Skeleton style={{ height: 16, width: 80 }} />
              </View>
              {entries.map((width) => (
                <View key={width} style={styles.entry}>
                  <Skeleton style={styles.image} />
                  <View style={styles.text}>
                    <Skeleton style={{ height: 16, width }} />
                    <Skeleton style={{ height: 12, width: 64 }} />
                  </View>
                </View>
              ))}
            </View>
          ))}
        </View>
        {phone ? null : (
          <View style={styles.side}>
            {DAYS.map((day) => (
              <View key={day} style={styles.sideDay}>
                <Skeleton style={{ height: 36, width: 40 }} />
                <Skeleton style={{ height: 16, width: WIDTHS[day % 5] }} />
              </View>
            ))}
          </View>
        )}
      </View>
    </Loading>
  )
}

const styles = StyleSheet.create({
  board: { flexDirection: "row", gap: 8 },
  column: {
    backgroundColor: semantics.muted,
    borderRadius: 24,
    flex: 1,
    gap: 20,
    minHeight: 540,
    padding: 8,
  },
  columnEntry: { borderRadius: 12, height: 56 },
  columnHead: { borderRadius: 16, height: 44 },
  columns: { alignItems: "flex-start", flexDirection: "row", gap: 24 },
  date: { borderRadius: 16, height: 56, width: 56 },
  day: {
    alignItems: "center",
    backgroundColor: semantics.surface,
    borderColor: semantics.border,
    borderRadius: 24,
    borderWidth: 1,
    flexDirection: "row",
    gap: 16,
    minHeight: 88,
    padding: 16,
  },
  entry: { alignItems: "center", flexDirection: "row", gap: 12, paddingVertical: 8 },
  fill: { flex: 1 },
  image: { borderRadius: 12, height: 56, width: 56 },
  list: { gap: 16 },
  meal: {
    backgroundColor: semantics.surface,
    borderColor: semantics.border,
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  mealEmpty: {
    backgroundColor: "transparent",
    borderColor: semantics.input,
    borderStyle: "dashed",
    paddingVertical: 4,
  },
  mealHead: { justifyContent: "center", minHeight: 44 },
  meals: { gap: 12 },
  side: { backgroundColor: semantics.muted, borderRadius: 24, gap: 4, padding: 8, width: 280 },
  sideDay: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    minHeight: 64,
    paddingHorizontal: 12,
  },
  text: { gap: 6 },
})
