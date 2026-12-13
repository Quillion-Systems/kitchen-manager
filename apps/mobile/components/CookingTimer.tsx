import { fontSizes, mobileFonts, primitives, semantics } from "@kitchen-manager/design-tokens"
import { useEffect, useRef } from "react"
import { Animated, StyleSheet, Text, View } from "react-native"
import { Button } from "./Button"

// Presentational: the parent owns the countdown (and its interval) and passes
// `remainingSeconds` in, so nothing here needs cleanup on unmount.

export type TimerState = "running" | "ending-soon" | "overtime"

export type CookingTimerProps = {
  label: string
  remainingSeconds: number
  totalSeconds: number
}

export function getTimerState(remainingSeconds: number): TimerState {
  if (remainingSeconds <= 0) return "overtime"
  if (remainingSeconds <= 180) return "ending-soon"
  return "running"
}

export function formatTimerClock(remainingSeconds: number): string {
  const isOver = remainingSeconds < 0
  const abs = Math.abs(Math.floor(remainingSeconds))
  const mins = String(Math.floor(abs / 60)).padStart(2, "0")
  const secs = String(abs % 60).padStart(2, "0")
  return `${isOver ? "+" : ""}${mins}:${secs}`
}

// Spoken form of the clock — "+00:35" reads badly on a screen reader.
function describeTimer(remainingSeconds: number): string {
  const abs = Math.abs(Math.floor(remainingSeconds))
  const mins = Math.floor(abs / 60)
  const secs = abs % 60
  const parts = [
    mins > 0 ? `${mins} ${mins === 1 ? "minute" : "minutes"}` : null,
    `${secs} ${secs === 1 ? "second" : "seconds"}`,
  ].filter(Boolean)
  return remainingSeconds < 0 ? `${parts.join(" ")} over` : `${parts.join(" ")} left`
}

const TIMER_COLORS: Record<TimerState, { text: string; bar: string; headerBg: string }> = {
  running: {
    text: semantics.primary,
    bar: semantics.accent,
    headerBg: semantics.soft,
  },
  "ending-soon": {
    text: primitives.amber[700],
    bar: semantics.warning,
    headerBg: primitives.amber[300],
  },
  overtime: {
    text: primitives.rust[700],
    bar: semantics.destructive,
    headerBg: primitives.rust[300],
  },
}

function progressPct(remainingSeconds: number, totalSeconds: number): number {
  if (getTimerState(remainingSeconds) === "overtime") return 100
  const safeTotal = Math.max(1, totalSeconds)
  const elapsed = Math.min(safeTotal, Math.max(0, safeTotal - remainingSeconds))
  return Math.round((elapsed / safeTotal) * 100)
}

// Animated fill — mirrors the web's 300ms width transition. Width can't use
// the native driver, so this runs on JS; it only ticks once a second.
function ProgressFill({ pct, color }: { pct: number; color: string }) {
  const progress = useRef(new Animated.Value(pct)).current

  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: pct,
      duration: 300,
      useNativeDriver: false,
    })
    animation.start()
    return () => animation.stop()
  }, [pct, progress])

  const width = progress.interpolate({
    inputRange: [0, 100],
    outputRange: ["0%", "100%"],
  })

  return <Animated.View style={[styles.fill, { backgroundColor: color, width }]} />
}

export function CookingTimer({ label, remainingSeconds, totalSeconds }: CookingTimerProps) {
  const state = getTimerState(remainingSeconds)
  const colors = TIMER_COLORS[state]
  const pct = progressPct(remainingSeconds, totalSeconds)

  return (
    <View
      accessible
      accessibilityLabel={`${label}, ${describeTimer(remainingSeconds)}`}
      style={styles.timer}
    >
      <View style={styles.timerHeader}>
        <Text numberOfLines={1} style={styles.timerLabel}>
          {label}
        </Text>
        <Text style={[styles.timerClock, { color: colors.text }]}>
          {formatTimerClock(remainingSeconds)}
        </Text>
      </View>
      <View style={styles.track}>
        <ProgressFill pct={pct} color={colors.bar} />
      </View>
    </View>
  )
}

export type CookStepIngredient = {
  amount: string
  name: string
  prepNote?: string
}

export type ActiveCookCardProps = {
  stepLabel: string
  recipeTitle: string
  remainingSeconds: number
  totalSeconds: number
  ingredients: ReadonlyArray<CookStepIngredient>
  actionLabel?: string
  onAction?: () => void
}

export function ActiveCookCard({
  stepLabel,
  recipeTitle,
  remainingSeconds,
  totalSeconds,
  ingredients,
  actionLabel = "Next step",
  onAction,
}: ActiveCookCardProps) {
  const state = getTimerState(remainingSeconds)
  const colors = TIMER_COLORS[state]
  const pct = progressPct(remainingSeconds, totalSeconds)

  return (
    <View style={styles.card}>
      <View
        accessible
        accessibilityLabel={`${stepLabel}, ${recipeTitle}, ${describeTimer(remainingSeconds)}`}
        style={[styles.cardHeader, { backgroundColor: colors.headerBg }]}
      >
        <View style={styles.cardHeaderText}>
          <Text numberOfLines={1} style={styles.stepLabel}>
            {stepLabel}
          </Text>
          <Text numberOfLines={1} style={styles.recipeTitle}>
            {recipeTitle}
          </Text>
        </View>
        <Text style={[styles.cardClock, { color: colors.text }]}>
          {formatTimerClock(remainingSeconds)}
        </Text>
      </View>
      <View style={styles.cardTrack}>
        <View style={[styles.cardFill, { backgroundColor: colors.bar, width: `${pct}%` }]} />
      </View>
      <View style={styles.ingredients}>
        {ingredients.map((item) => (
          <View
            key={`${item.amount}-${item.name}-${item.prepNote ?? ""}`}
            style={styles.ingredient}
          >
            <Text style={styles.amount}>{item.amount}</Text>
            <View style={styles.ingredientText}>
              <Text style={styles.ingredientName}>{item.name}</Text>
              {item.prepNote ? <Text style={styles.prepNote}>{item.prepNote}</Text> : null}
            </View>
          </View>
        ))}
      </View>
      {actionLabel ? (
        <View style={styles.action}>
          <Button variant="primary" size="md" onPress={onAction}>
            {actionLabel}
          </Button>
        </View>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  timer: { gap: 8, width: "100%" },
  timerHeader: {
    alignItems: "baseline",
    flexDirection: "row",
    gap: 8,
    justifyContent: "space-between",
  },
  timerLabel: {
    color: semantics.foreground,
    flexShrink: 1,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.sm,
  },
  timerClock: {
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.lg,
    fontVariant: ["tabular-nums"],
  },
  track: {
    backgroundColor: semantics.muted,
    borderRadius: 999,
    height: 8,
    overflow: "hidden",
    width: "100%",
  },
  fill: { borderRadius: 999, height: "100%" },
  card: {
    backgroundColor: semantics.inputBackground,
    borderColor: semantics.border,
    borderRadius: 24,
    borderWidth: 1,
    overflow: "hidden",
    width: "100%",
  },
  cardHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  cardHeaderText: { flexShrink: 1 },
  stepLabel: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes.sm,
  },
  recipeTitle: {
    color: primitives.forest[700],
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.xs,
  },
  cardClock: {
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.sm,
    fontVariant: ["tabular-nums"],
  },
  cardTrack: { backgroundColor: semantics.muted, height: 6, width: "100%" },
  cardFill: { height: "100%" },
  ingredients: { gap: 8, padding: 16 },
  ingredient: { alignItems: "baseline", flexDirection: "row", gap: 10 },
  amount: {
    color: semantics.primary,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.sm,
    fontVariant: ["tabular-nums"],
    width: 56,
  },
  ingredientText: { flex: 1 },
  ingredientName: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.sm,
  },
  prepNote: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.xs,
  },
  action: { paddingBottom: 16, paddingHorizontal: 16, paddingTop: 4 },
})
