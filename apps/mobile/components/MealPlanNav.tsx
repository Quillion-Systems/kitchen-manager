import { fontSizes, mobileFonts, semantics } from "@kitchen-manager/design-tokens"
import { addDays, planDateLabel, weekDates, weekStart } from "@kitchen-manager/powersync"
import { ChevronLeft, ChevronRight } from "lucide-react-native"
import type { ReactNode } from "react"
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native"
import { IconButton, iconButtonIconColor } from "./IconButton"

// RN mirror of apps/web/src/components/meal-plan-nav.tsx — moving around the
// meal plan a week or a day at a time. What's shown, the way back and the
// arrows share one line.

export type MealPlanNavProps = {
  date: string
  today: string
  onDateChange: (date: string) => void
}

export function JumpLink({
  label,
  onPress,
  roomy = false,
}: {
  label: string
  onPress: () => void
  roomy?: boolean
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.back, roomy && styles.backRoomy, pressed && styles.pressed]}
    >
      <Text style={styles.backText}>{label}</Text>
    </Pressable>
  )
}

function NavLine({
  unit,
  title,
  back,
  onPrevious,
  onNext,
}: {
  unit: string
  title: ReactNode
  // The way back to now, while somewhere else.
  back?: { label: string; onPress: () => void } | null
  onPrevious: () => void
  onNext: () => void
}) {
  const narrow = useWindowDimensions().width < 380
  const color = iconButtonIconColor.white
  return (
    <View style={styles.line}>
      <Text
        accessibilityRole="header"
        accessibilityLiveRegion="polite"
        numberOfLines={1}
        style={[styles.title, narrow && styles.titleNarrow]}
      >
        {title}
      </Text>
      {back ? <JumpLink {...back} roomy={!narrow} /> : null}
      <IconButton variant="white" accessibilityLabel={`Previous ${unit}`} onPress={onPrevious}>
        <ChevronLeft size={20} color={color} />
      </IconButton>
      <IconButton variant="white" accessibilityLabel={`Next ${unit}`} onPress={onNext}>
        <ChevronRight size={20} color={color} />
      </IconButton>
    </View>
  )
}

export function WeekNav({
  date,
  today,
  onDateChange,
  back = true,
}: MealPlanNavProps & {
  // Offers a way back to this week. The day view has its own way back to today.
  back?: boolean
}) {
  const days = weekDates(weekStart(date))
  // Another week opens on its Monday; coming back to this one opens today.
  const go = (by: number) => {
    const monday = addDays(weekStart(date), by)
    onDateChange(weekDates(monday).includes(today) ? today : monday)
  }
  return (
    <NavLine
      unit="week"
      title={`${planDateLabel(days[0] ?? date, "monthDay")} – ${planDateLabel(days[6] ?? date, "monthDay")}`}
      back={
        !back || days.includes(today)
          ? null
          : { label: "This week", onPress: () => onDateChange(today) }
      }
      onPrevious={() => go(-7)}
      onNext={() => go(7)}
    />
  )
}

export function DayNav({ date, today, onDateChange }: MealPlanNavProps) {
  return (
    <NavLine
      unit="day"
      title={
        date === today ? (
          <Text>
            Today <Text style={styles.titleQuiet}>{planDateLabel(date, "monthDay")}</Text>
          </Text>
        ) : (
          planDateLabel(date)
        )
      }
      back={date === today ? null : { label: "Back to today", onPress: () => onDateChange(today) }}
      onPrevious={() => onDateChange(addDays(date, -1))}
      onNext={() => onDateChange(addDays(date, 1))}
    />
  )
}

const styles = StyleSheet.create({
  back: { justifyContent: "center", minHeight: 44 },
  backRoomy: { marginRight: 8 },
  backText: {
    color: semantics.primary,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.sm,
    textDecorationLine: "underline",
  },
  line: { alignItems: "center", flexDirection: "row", gap: 6 },
  pressed: { opacity: 0.6 },
  title: {
    color: semantics.foreground,
    flex: 1,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes.xl,
    fontVariant: ["tabular-nums"],
    letterSpacing: fontSizes.xl * -0.02,
  },
  titleNarrow: { fontSize: fontSizes.md },
  titleQuiet: { color: semantics.mutedForeground, fontFamily: mobileFonts.sansMedium },
})
