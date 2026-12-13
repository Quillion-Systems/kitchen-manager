import { fontSizes, mobileFonts, primitives, semantics } from "@kitchen-manager/design-tokens"
import { ChevronDown } from "lucide-react-native"
import { useState } from "react"
import { Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native"
import { Button } from "./Button"
import { Chip } from "./Chip"

export type DateRangePreset = {
  label: string
  startDay: number
  endDay: number
}

export type DateRangePickerProps = {
  monthShortLabel?: string
  monthFullLabel?: string
  year?: number
  daysInMonth?: number
  startOffset?: number
  maxSelectableDay?: number
  defaultStartDay?: number
  defaultEndDay?: number
  presets?: ReadonlyArray<DateRangePreset>
  onApply?: (range: { startDay: number; endDay: number }) => void
}

const DEFAULT_PRESETS: ReadonlyArray<DateRangePreset> = [
  { label: "Today", startDay: 29, endDay: 29 },
  { label: "Last 7 days", startDay: 23, endDay: 29 },
  { label: "Last 30 days", startDay: 1, endDay: 29 },
]

const CUSTOM_LABEL = "Custom"

const WEEKDAY_HEADS = [
  { id: "mon", label: "M" },
  { id: "tue", label: "T" },
  { id: "wed", label: "W" },
  { id: "thu", label: "T" },
  { id: "fri", label: "F" },
  { id: "sat", label: "S" },
  { id: "sun", label: "S" },
] as const

// 0 = leading/trailing blank; otherwise a day number. Chunked into week rows
// because RN has no CSS grid.
function toWeeks(startOffset: number, daysInMonth: number): number[][] {
  const cells = [
    ...Array.from({ length: startOffset }, () => 0),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]
  const weeks: number[][] = []
  for (let i = 0; i < cells.length; i += 7) {
    const week = cells.slice(i, i + 7)
    while (week.length < 7) week.push(0)
    weeks.push(week)
  }
  return weeks
}

export function DateRangePicker({
  monthShortLabel = "Sep",
  monthFullLabel = "September",
  year = 2026,
  daysInMonth = 30,
  startOffset = 1,
  maxSelectableDay = 29,
  defaultStartDay = 21,
  defaultEndDay = 27,
  presets = DEFAULT_PRESETS,
  onApply,
}: DateRangePickerProps) {
  const [rangeStart, setRangeStart] = useState(defaultStartDay)
  const [rangeEnd, setRangeEnd] = useState<number | null>(defaultEndDay)
  const [activePreset, setActivePreset] = useState(CUSTOM_LABEL)

  const effectiveEnd = rangeEnd ?? rangeStart
  const dayCount = effectiveEnd - rangeStart + 1
  const rangeText = `${monthShortLabel} ${rangeStart} – ${
    rangeEnd !== null ? `${monthShortLabel} ${rangeEnd}` : "…"
  }, ${year}`

  function pickDay(day: number) {
    if (rangeEnd === null && day >= rangeStart) {
      setRangeEnd(day)
    } else {
      setRangeStart(day)
      setRangeEnd(null)
    }
    setActivePreset(CUSTOM_LABEL)
  }

  function pickPreset(preset: DateRangePreset) {
    setRangeStart(preset.startDay)
    setRangeEnd(preset.endDay)
    setActivePreset(preset.label)
  }

  const weeks = toWeeks(startOffset, daysInMonth)

  return (
    <View style={styles.card}>
      <Text style={styles.eyebrow}>Date range picker</Text>

      {/* Read-only summary of the current range — not interactive on web either. */}
      <View style={styles.summary}>
        <Text numberOfLines={1} style={styles.summaryText}>
          {rangeText}
        </Text>
        <ChevronDown size={16} color={semantics.primary} />
      </View>

      <View style={styles.presets}>
        {presets.map((preset) => (
          <Chip
            key={preset.label}
            selected={activePreset === preset.label}
            onToggle={() => pickPreset(preset)}
          >
            {preset.label}
          </Chip>
        ))}
        <Chip
          selected={activePreset === CUSTOM_LABEL}
          onToggle={() => setActivePreset(CUSTOM_LABEL)}
        >
          {CUSTOM_LABEL}
        </Chip>
      </View>

      <View style={styles.calendar}>
        <Text style={styles.monthTitle} accessibilityRole="header">
          {monthFullLabel} {year}
        </Text>
        <View style={styles.week}>
          {WEEKDAY_HEADS.map((head) => (
            <Text key={head.id} style={styles.weekday}>
              {head.label}
            </Text>
          ))}
        </View>
        {weeks.map((week, weekIndex) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: week rows are positional and never reorder
          <View key={weekIndex} style={styles.week}>
            {week.map((day, cellIndex) => {
              if (day === 0) {
                // biome-ignore lint/suspicious/noArrayIndexKey: blank pads are positional
                return <View key={`pad-${cellIndex}`} style={styles.dayCell} />
              }
              const disabled = day > maxSelectableDay
              const inRange = day >= rangeStart && day <= effectiveEnd
              const isStart = day === rangeStart
              const isEnd = day === effectiveEnd
              const isEdge = isStart || isEnd

              // The selected band runs edge-to-edge, so only its ends get
              // rounded corners.
              const radius: ViewStyle =
                isStart && isEnd
                  ? styles.roundAll
                  : isStart
                    ? styles.roundLeft
                    : isEnd
                      ? styles.roundRight
                      : inRange
                        ? styles.roundNone
                        : styles.roundAll

              return (
                <Pressable
                  key={day}
                  accessibilityRole="button"
                  accessibilityLabel={`${monthFullLabel} ${day}`}
                  accessibilityState={{ selected: inRange, disabled }}
                  disabled={disabled}
                  onPress={() => pickDay(day)}
                  style={({ pressed }) => [
                    styles.dayCell,
                    styles.day,
                    radius,
                    isEdge ? styles.dayEdge : inRange ? styles.dayInRange : null,
                    pressed && !inRange && styles.dayPressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.dayText,
                      isEdge
                        ? styles.dayTextEdge
                        : inRange
                          ? styles.dayTextInRange
                          : disabled
                            ? styles.dayTextDisabled
                            : styles.dayTextIdle,
                    ]}
                  >
                    {day}
                  </Text>
                </Pressable>
              )
            })}
          </View>
        ))}
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          {rangeEnd !== null
            ? `${dayCount} ${dayCount === 1 ? "day" : "days"} selected`
            : "Pick an end date"}
        </Text>
        <Button
          variant="primary"
          size="sm"
          disabled={rangeEnd === null}
          onPress={() => onApply?.({ startDay: rangeStart, endDay: effectiveEnd })}
        >
          Apply
        </Button>
      </View>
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
  eyebrow: {
    color: primitives.forest[700],
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.xs,
    letterSpacing: fontSizes.xs * 0.06,
    textTransform: "uppercase",
  },
  // Web draws a 3px accent ring outside the border (ring-3 ring-accent); RN's
  // outline* props (new architecture) draw it without shifting layout.
  summary: {
    alignItems: "center",
    backgroundColor: semantics.inputBackground,
    borderColor: semantics.primary,
    borderRadius: 16,
    borderWidth: 1.5,
    flexDirection: "row",
    gap: 10,
    height: 52,
    justifyContent: "space-between",
    outlineColor: semantics.accent,
    outlineStyle: "solid",
    outlineWidth: 3,
    paddingHorizontal: 16,
  },
  summaryText: {
    color: semantics.foreground,
    flexShrink: 1,
    fontFamily: mobileFonts.sansMedium,
    fontSize: fontSizes.sm,
    fontVariant: ["tabular-nums"],
  },
  presets: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  calendar: { gap: 4 },
  monthTitle: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.base,
    marginBottom: 2,
  },
  week: { flexDirection: "row" },
  weekday: {
    color: primitives.forest[700],
    flex: 1,
    fontFamily: mobileFonts.sansMedium,
    fontSize: fontSizes["2xs"],
    paddingVertical: 4,
    textAlign: "center",
  },
  dayCell: { flex: 1, height: 40 },
  day: { alignItems: "center", justifyContent: "center" },
  roundAll: { borderRadius: 12 },
  roundLeft: { borderBottomLeftRadius: 12, borderTopLeftRadius: 12 },
  roundRight: { borderBottomRightRadius: 12, borderTopRightRadius: 12 },
  roundNone: { borderRadius: 0 },
  dayEdge: { backgroundColor: semantics.primary },
  dayInRange: { backgroundColor: semantics.soft },
  dayPressed: { backgroundColor: semantics.background },
  dayText: { fontSize: fontSizes.xs, fontVariant: ["tabular-nums"] },
  dayTextEdge: { color: semantics.accent, fontFamily: mobileFonts.sansBold },
  dayTextInRange: { color: semantics.foreground, fontFamily: mobileFonts.sansMedium },
  dayTextDisabled: { color: semantics.input, fontFamily: mobileFonts.sansRegular },
  dayTextIdle: { color: semantics.foreground, fontFamily: mobileFonts.sansRegular },
  footer: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
    justifyContent: "space-between",
  },
  footerText: {
    color: primitives.forest[700],
    flexShrink: 1,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.xs,
    fontVariant: ["tabular-nums"],
  },
})
