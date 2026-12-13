import { fontSizes, mobileFonts, primitives, semantics } from "@kitchen-manager/design-tokens"
import { type ReactNode, useEffect, useRef } from "react"
import { Animated, StyleSheet, Text, View } from "react-native"
import { Button } from "./Button"

export type StepProgressProps = {
  currentStep: number
  totalSteps: number
  stepLabel?: string
}

export function StepProgress({ currentStep, totalSteps, stepLabel }: StepProgressProps) {
  const safeTotal = Math.max(1, totalSteps)
  const clamped = Math.min(Math.max(0, currentStep), safeTotal)
  const pct = Math.round((clamped / safeTotal) * 100)

  return (
    <View style={styles.progress}>
      <View style={styles.progressHeader}>
        <Text style={styles.progressLabel}>
          Step {clamped} of {safeTotal}
          {stepLabel ? ` · ${stepLabel}` : ""}
        </Text>
        <Text style={styles.progressPct}>{pct}%</Text>
      </View>
      <View
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: safeTotal, now: clamped }}
        style={styles.segments}
      >
        {Array.from({ length: safeTotal }, (_, i) => i + 1).map((stepNum) => (
          <View
            key={stepNum}
            style={[styles.segment, stepNum <= clamped ? styles.segmentDone : styles.segmentTodo]}
          />
        ))}
      </View>
    </View>
  )
}

export type SkeletonProps = {
  showMedia?: boolean
  lines?: number
}

const LINE_WIDTHS = ["70%", "40%", "55%"] as const

export function Skeleton({ showMedia = true, lines = 2 }: SkeletonProps) {
  // animate-pulse: fade opacity 1 → 0.5 → 1 on a loop.
  const opacity = useRef(new Animated.Value(1)).current
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.5, duration: 1000, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: 1000, useNativeDriver: true }),
      ]),
    )
    loop.start()
    return () => loop.stop()
  }, [opacity])

  return (
    <Animated.View
      accessibilityState={{ busy: true }}
      accessibilityLabel="Loading"
      accessibilityLiveRegion="polite"
      style={[styles.skeleton, { opacity }]}
    >
      {showMedia ? <View style={styles.skeletonMedia} /> : null}
      <View style={styles.skeletonLines}>
        {Array.from({ length: Math.max(1, lines) }, (_, i) => i).map((i) => (
          <View
            key={i}
            style={[styles.skeletonLine, { width: LINE_WIDTHS[i % LINE_WIDTHS.length] }]}
          />
        ))}
      </View>
    </Animated.View>
  )
}

export type EmptyStateCardProps = {
  icon?: ReactNode
  title: string
  description?: string
  actionLabel?: string
  onAction?: () => void
}

export function EmptyStateCard({
  icon = "✱",
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateCardProps) {
  return (
    <View style={styles.empty}>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={styles.emptyIcon}
      >
        {typeof icon === "string" ? <Text style={styles.emptyIconText}>{icon}</Text> : icon}
      </View>
      <Text accessibilityRole="header" style={styles.emptyTitle}>
        {title}
      </Text>
      {description ? <Text style={styles.emptyDescription}>{description}</Text> : null}
      {actionLabel ? (
        <View style={styles.emptyAction}>
          <Button variant="primary" size="md" onPress={onAction}>
            {actionLabel}
          </Button>
        </View>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  empty: {
    alignItems: "center",
    backgroundColor: semantics.background,
    borderRadius: 24,
    gap: 12,
    paddingHorizontal: 24,
    paddingVertical: 32,
    width: "100%",
  },
  emptyAction: { marginTop: 4 },
  emptyDescription: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
    lineHeight: fontSizes.sm * 1.45,
    maxWidth: 240,
    textAlign: "center",
  },
  emptyIcon: {
    alignItems: "center",
    backgroundColor: semantics.soft,
    borderRadius: 20,
    height: 64,
    justifyContent: "center",
    width: 64,
  },
  emptyIconText: {
    color: semantics.primary,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes["3xl"],
  },
  emptyTitle: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes.lg,
    letterSpacing: -0.4,
    textAlign: "center",
  },
  progress: { gap: 10, width: "100%" },
  progressHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    justifyContent: "space-between",
  },
  progressLabel: {
    color: semantics.foreground,
    flexShrink: 1,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.sm,
  },
  progressPct: {
    color: primitives.forest[700],
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
    fontVariant: ["tabular-nums"],
  },
  segment: { borderRadius: 999, flex: 1, height: 6 },
  segmentDone: { backgroundColor: semantics.primary },
  segments: { flexDirection: "row", gap: 6 },
  segmentTodo: { backgroundColor: semantics.border },
  skeleton: { alignItems: "center", flexDirection: "row", gap: 12, width: "100%" },
  skeletonLine: { backgroundColor: semantics.muted, borderRadius: 999, height: 12 },
  skeletonLines: { flex: 1, gap: 8 },
  skeletonMedia: {
    backgroundColor: semantics.muted,
    borderRadius: 14,
    height: 48,
    width: 48,
  },
})
