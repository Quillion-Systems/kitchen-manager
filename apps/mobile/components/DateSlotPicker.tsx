import { fontSizes, mobileFonts, semantics } from "@kitchen-manager/design-tokens"
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native"

export type DateOption = {
  value: string
  dayOfWeek: string
  dayNumber: number | string
  disabled?: boolean
}

export type TimeSlotOption = {
  value: string
  label: string
  disabled?: boolean
}

export type DateSlotPickerProps = {
  dates: ReadonlyArray<DateOption>
  selectedDate: string
  onDateChange: (value: string) => void
  slots: ReadonlyArray<TimeSlotOption>
  selectedSlot: string
  onSlotChange: (value: string) => void
}

// Mirrors the web grid breakpoints (2 cols → 3 at 420px → 5 at 640px). Keyed
// off the window rather than the card because RN has no container queries.
function slotColumns(windowWidth: number) {
  if (windowWidth >= 640) return 5
  if (windowWidth >= 420) return 3
  return 2
}

export function DateSlotPicker({
  dates,
  selectedDate,
  onDateChange,
  slots,
  selectedSlot,
  onSlotChange,
}: DateSlotPickerProps) {
  const { width } = useWindowDimensions()
  const columns = slotColumns(width)
  const rows: TimeSlotOption[][] = []
  for (let i = 0; i < slots.length; i += columns) rows.push(slots.slice(i, i + columns))

  return (
    <View style={styles.card}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.dates}
      >
        {dates.map((date) => {
          const active = date.value === selectedDate
          return (
            <Pressable
              key={date.value}
              accessibilityRole="button"
              accessibilityState={{ selected: active, disabled: !!date.disabled }}
              accessibilityLabel={`${date.dayOfWeek} ${date.dayNumber}`}
              disabled={date.disabled}
              onPress={() => onDateChange(date.value)}
              style={({ pressed }) => [
                styles.date,
                active ? styles.dateActive : styles.dateIdle,
                pressed && !active && styles.datePressed,
                date.disabled && styles.disabled,
              ]}
            >
              <Text
                style={[styles.dateWeekday, active ? styles.textOnPrimary : styles.textPrimary]}
              >
                {date.dayOfWeek}
              </Text>
              <Text style={[styles.dateNumber, active ? styles.textOnPrimary : styles.textPrimary]}>
                {date.dayNumber}
              </Text>
            </Pressable>
          )
        })}
      </ScrollView>

      <View style={styles.slotGrid}>
        {rows.map((row) => (
          <View key={row[0]?.value} style={styles.slotRow}>
            {row.map((slot) => {
              const active = slot.value === selectedSlot && !slot.disabled
              return (
                <Pressable
                  key={slot.value}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active, disabled: !!slot.disabled }}
                  accessibilityLabel={slot.label}
                  disabled={slot.disabled}
                  onPress={() => onSlotChange(slot.value)}
                  style={({ pressed }) => [
                    styles.slot,
                    slot.disabled
                      ? styles.slotDisabled
                      : active
                        ? styles.slotActive
                        : styles.slotIdle,
                    pressed && !active && !slot.disabled && styles.slotPressed,
                  ]}
                >
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.slotLabel,
                      slot.disabled
                        ? styles.slotLabelDisabled
                        : active
                          ? styles.slotLabelActive
                          : styles.slotLabelIdle,
                    ]}
                  >
                    {slot.label}
                  </Text>
                </Pressable>
              )
            })}
            {/* Pad the final row so its cells keep the same width as the rest. */}
            {Array.from(
              { length: columns - row.length },
              (_, i) => `${row[0]?.value}-pad-${i}`,
            ).map((key) => (
              <View key={key} style={styles.slotPad} />
            ))}
          </View>
        ))}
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
  dates: { gap: 8, paddingBottom: 4 },
  date: {
    alignItems: "center",
    borderRadius: 20,
    borderWidth: 1.5,
    gap: 2,
    height: 76,
    justifyContent: "center",
    width: 64,
  },
  dateActive: { backgroundColor: semantics.primary, borderColor: semantics.primary },
  dateIdle: { backgroundColor: "transparent", borderColor: semantics.input },
  datePressed: { backgroundColor: semantics.background },
  disabled: { opacity: 0.5 },
  dateWeekday: { fontFamily: mobileFonts.sansMedium, fontSize: fontSizes.xs },
  dateNumber: {
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes.lg,
    fontVariant: ["tabular-nums"],
    letterSpacing: fontSizes.lg * -0.02,
  },
  textOnPrimary: { color: semantics.accent },
  textPrimary: { color: semantics.primary },
  slotGrid: { gap: 8 },
  slotRow: { flexDirection: "row", gap: 8 },
  slotPad: { flex: 1 },
  slot: {
    alignItems: "center",
    borderRadius: 14,
    borderWidth: 1.5,
    flex: 1,
    height: 48,
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  slotActive: { backgroundColor: semantics.accent, borderColor: semantics.accent },
  slotDisabled: { backgroundColor: semantics.muted, borderColor: semantics.muted },
  slotIdle: { backgroundColor: semantics.inputBackground, borderColor: semantics.input },
  slotPressed: { borderColor: semantics.primary },
  slotLabel: { fontSize: fontSizes.sm, fontVariant: ["tabular-nums"] },
  slotLabelActive: { color: semantics.accentForeground, fontFamily: mobileFonts.sansBold },
  slotLabelDisabled: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansMedium,
    textDecorationLine: "line-through",
  },
  slotLabelIdle: { color: semantics.foreground, fontFamily: mobileFonts.sansMedium },
})
