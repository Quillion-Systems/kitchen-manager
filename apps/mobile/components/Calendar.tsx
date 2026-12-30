import { fontSizes, mobileFonts, semantics } from "@kitchen-manager/design-tokens"
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react-native"
import { useEffect, useState } from "react"
import { Animated, Pressable, StyleSheet, Text, View } from "react-native"
import { useToggle } from "./motion"

// RN mirror of apps/web/src/components/calendar.tsx — one month to pick a day
// from. Press the month's name to jump to another month or year, for things that
// keep. Dates are "2027-01-17".
export type CalendarProps = {
  value: string | null
  onSelect: (date: string) => void
  // Marks today. Left out, it's the day it is.
  today?: string
}

const DAY = 86_400_000
const parse = (iso: string) => new Date(`${iso}T00:00:00Z`)
const iso = (d: Date) => d.toISOString().slice(0, 10)
const show = (d: Date, options: Intl.DateTimeFormatOptions) =>
  d.toLocaleDateString("en-US", { timeZone: "UTC", ...options })
export const todayIso = () => {
  const d = new Date()
  return iso(new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())))
}
const first = (date: string) => `${date.slice(0, 7)}-01`
const shiftMonth = (month: string, by: number) => {
  const d = parse(month)
  return iso(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + by, 1)))
}
const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]

export function Calendar({ value, onSelect, today = todayIso() }: CalendarProps) {
  const [month, setMonth] = useState(first(value ?? today))
  const [months, setMonths] = useState(false)
  useEffect(() => {
    if (value) setMonth(first(value))
  }, [value])
  const rotate = useToggle(months).interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "180deg"],
  })

  const start = parse(month)
  const year = start.getUTCFullYear()
  const lead = (start.getUTCDay() + 6) % 7
  const length = new Date(Date.UTC(year, start.getUTCMonth() + 1, 0)).getUTCDate()
  const days = Array.from({ length }, (_, i) => iso(new Date(start.getTime() + i * DAY)))

  return (
    <View style={styles.root}>
      {/* The month leads and its two arrows sit together, apart from the sheet's own way back. */}
      <View style={styles.head}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: months }}
          onPress={() => setMonths(!months)}
          style={({ pressed }) => [styles.title, pressed && styles.pressed]}
        >
          <Text accessibilityLiveRegion="polite" style={styles.titleText}>
            {months ? year : show(start, { month: "long", year: "numeric" })}
          </Text>
          <Animated.View style={{ transform: [{ rotate }] }}>
            <ChevronDown size={16} color={semantics.foreground} strokeWidth={2.5} />
          </Animated.View>
        </Pressable>
        <View style={styles.arrows}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={months ? "Year before" : "Month before"}
            onPress={() => setMonth(shiftMonth(month, months ? -12 : -1))}
            style={({ pressed }) => [styles.arrow, pressed && styles.pressed]}
          >
            <ChevronLeft size={20} color={semantics.foreground} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={months ? "Year after" : "Month after"}
            onPress={() => setMonth(shiftMonth(month, months ? 12 : 1))}
            style={({ pressed }) => [styles.arrow, pressed && styles.pressed]}
          >
            <ChevronRight size={20} color={semantics.foreground} />
          </Pressable>
        </View>
      </View>
      {/* Both are as tall as the longest month, so the arrows stay under the finger. */}
      <View style={styles.grid}>
        {months
          ? Array.from({ length: 12 }, (_, i) => iso(new Date(Date.UTC(year, i, 1)))).map((m) => {
              const picked = !!value && first(value) === m
              return (
                <View key={m} style={styles.monthCell}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={show(parse(m), { month: "long", year: "numeric" })}
                    accessibilityState={{ selected: picked }}
                    onPress={() => {
                      setMonth(m)
                      setMonths(false)
                    }}
                    style={({ pressed }) => [
                      styles.month,
                      picked
                        ? styles.picked
                        : first(today) === m
                          ? styles.today
                          : pressed && styles.pressed,
                    ]}
                  >
                    <Text style={[styles.monthText, picked && styles.pickedText]}>
                      {show(parse(m), { month: "short" })}
                    </Text>
                  </Pressable>
                </View>
              )
            })
          : [
              ...WEEK.map((d) => (
                <Text key={d} style={[styles.cell, styles.weekday]}>
                  {d}
                </Text>
              )),
              ...WEEK.slice(0, lead).map((d) => <View key={`before-${d}`} style={styles.cell} />),
              ...days.map((d, i) => {
                const picked = d === value
                return (
                  <View key={d} style={styles.cell}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={show(parse(d), {
                        weekday: "long",
                        month: "long",
                        day: "numeric",
                        year: "numeric",
                      })}
                      accessibilityState={{ selected: picked }}
                      onPress={() => onSelect(d)}
                      style={({ pressed }) => [
                        styles.day,
                        picked
                          ? styles.picked
                          : d === today
                            ? styles.today
                            : pressed && styles.pressed,
                      ]}
                    >
                      <Text
                        style={[
                          styles.dayText,
                          d < today && styles.past,
                          d === today && styles.todayText,
                          picked && styles.pickedText,
                        ]}
                      >
                        {i + 1}
                      </Text>
                    </Pressable>
                  </View>
                )
              }),
            ]}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  arrow: {
    alignItems: "center",
    borderRadius: 999,
    height: 44,
    justifyContent: "center",
    width: 44,
  },
  arrows: { flexDirection: "row", marginLeft: "auto" },
  cell: { alignItems: "center", width: `${100 / 7}%` },
  day: {
    alignItems: "center",
    borderRadius: 999,
    height: 44,
    justifyContent: "center",
    width: 44,
  },
  dayText: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansMedium,
    fontSize: fontSizes.base,
    fontVariant: ["tabular-nums"],
  },
  grid: { alignContent: "flex-start", flexDirection: "row", flexWrap: "wrap", height: 292 },
  head: { alignItems: "center", flexDirection: "row" },
  month: { alignItems: "center", borderRadius: 999, flex: 1, justifyContent: "center" },
  monthCell: { height: 73, padding: 4, width: `${100 / 3}%` },
  monthText: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.base,
  },
  past: { color: semantics.mutedForeground },
  picked: { backgroundColor: semantics.primary },
  pickedText: { color: semantics.accent, fontFamily: mobileFonts.sansExtrabold },
  pressed: { backgroundColor: semantics.muted },
  root: { gap: 8 },
  title: {
    alignItems: "center",
    borderRadius: 999,
    flexDirection: "row",
    gap: 6,
    height: 44,
    marginLeft: -12,
    paddingHorizontal: 12,
  },
  titleText: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes.base,
    fontVariant: ["tabular-nums"],
  },
  today: { backgroundColor: semantics.soft },
  todayText: { color: semantics.primary, fontFamily: mobileFonts.sansExtrabold },
  weekday: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.xs,
    height: 28,
    lineHeight: 28,
    textAlign: "center",
  },
})
