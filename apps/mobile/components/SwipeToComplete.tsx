import { fontSizes, mobileFonts, primitives, semantics } from "@kitchen-manager/design-tokens"
import { useEffect, useRef, useState } from "react"
import {
  type AccessibilityActionEvent,
  AccessibilityInfo,
  Animated,
  type LayoutChangeEvent,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native"

export type SwipeToCompleteProps = {
  label?: string
  completedLabel?: string
  undoLabel?: string
  completed?: boolean
  defaultCompleted?: boolean
  onComplete?: () => void
  onUndo?: () => void
}

// Track is 64 tall with a 56 knob inset 4 on each side, so the knob can travel
// the track width minus 64 before it hits the right edge.
const KNOB_INSET = 4
const KNOB_SIZE = 56
const COMPLETE_THRESHOLD = 0.85

export function SwipeToComplete({
  label = "Swipe to finish cooking →",
  completedLabel = "✓ Cooked & pantry updated",
  undoLabel = "Undo",
  completed: controlledCompleted,
  defaultCompleted = false,
  onComplete,
  onUndo,
}: SwipeToCompleteProps) {
  const [internalCompleted, setInternalCompleted] = useState(defaultCompleted)
  const completed = controlledCompleted ?? internalCompleted
  const translateX = useRef(new Animated.Value(0)).current
  const maxTravelRef = useRef(1)

  function finish() {
    if (controlledCompleted === undefined) setInternalCompleted(true)
    translateX.setValue(0)
    onComplete?.()
    AccessibilityInfo.announceForAccessibility(completedLabel)
  }

  function reset() {
    if (controlledCompleted === undefined) setInternalCompleted(false)
    translateX.setValue(0)
    onUndo?.()
  }

  // The PanResponder is created once, so it reads the latest `finish` through
  // a ref rather than closing over the first render's props.
  const finishRef = useRef(finish)
  finishRef.current = finish

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dx) > 4,
      // Don't let a parent ScrollView steal the drag mid-swipe.
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, gesture) => {
        translateX.setValue(Math.max(0, Math.min(maxTravelRef.current, gesture.dx)))
      },
      onPanResponderRelease: (_, gesture) => {
        const maxTravel = maxTravelRef.current
        if (gesture.dx >= maxTravel * COMPLETE_THRESHOLD) {
          Animated.timing(translateX, {
            toValue: maxTravel,
            duration: 120,
            useNativeDriver: true,
          }).start(() => finishRef.current())
        } else {
          Animated.spring(translateX, { toValue: 0, useNativeDriver: true }).start()
        }
      },
      onPanResponderTerminate: () => {
        Animated.spring(translateX, { toValue: 0, useNativeDriver: true }).start()
      },
    }),
  ).current

  // Stop any in-flight snap animation if we unmount mid-gesture.
  useEffect(() => () => translateX.stopAnimation(), [translateX])

  function handleLayout(event: LayoutChangeEvent) {
    maxTravelRef.current = Math.max(1, event.nativeEvent.layout.width - KNOB_SIZE - KNOB_INSET * 2)
  }

  // Screen readers can't perform the drag, so expose the track as a single
  // button whose default "activate" action (double-tap) completes it.
  function handleAccessibilityAction(event: AccessibilityActionEvent) {
    if (event.nativeEvent.actionName === "activate") finish()
  }

  if (completed) {
    return (
      <View style={styles.completed}>
        <Text numberOfLines={1} style={styles.completedLabel} accessibilityLiveRegion="polite">
          {completedLabel}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={undoLabel}
          onPress={reset}
          style={({ pressed }) => [styles.undo, pressed && styles.undoPressed]}
        >
          <Text style={styles.undoLabel}>{undoLabel}</Text>
        </Pressable>
      </View>
    )
  }

  const labelOpacity = translateX.interpolate({
    inputRange: [0, 160],
    outputRange: [1, 0],
    extrapolate: "clamp",
  })

  return (
    <View
      accessible
      accessibilityRole="button"
      // Strip the decorative arrow so it isn't read aloud as "right arrow".
      accessibilityLabel={label.replace(/\s*[→›»]+\s*$/, "")}
      accessibilityHint="Double-tap to complete"
      accessibilityActions={[{ name: "activate", label }]}
      onAccessibilityAction={handleAccessibilityAction}
      onLayout={handleLayout}
      style={styles.track}
    >
      <Animated.Text numberOfLines={1} style={[styles.trackLabel, { opacity: labelOpacity }]}>
        {label}
      </Animated.Text>
      <Animated.View
        {...panResponder.panHandlers}
        style={[styles.knob, { transform: [{ translateX }] }]}
      >
        <Text style={styles.knobGlyph}>✱</Text>
      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  track: {
    alignItems: "center",
    backgroundColor: semantics.foreground,
    borderRadius: 999,
    flexDirection: "row",
    height: 64,
    justifyContent: "center",
    overflow: "hidden",
    width: "100%",
  },
  trackLabel: {
    color: semantics.soft,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.sm,
    paddingLeft: 64,
    paddingRight: 16,
  },
  knob: {
    alignItems: "center",
    backgroundColor: semantics.accent,
    borderRadius: 999,
    height: KNOB_SIZE,
    justifyContent: "center",
    left: KNOB_INSET,
    position: "absolute",
    top: KNOB_INSET,
    width: KNOB_SIZE,
  },
  knobGlyph: {
    color: semantics.accentForeground,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes.xl,
  },
  completed: {
    alignItems: "center",
    backgroundColor: semantics.accent,
    borderRadius: 999,
    flexDirection: "row",
    gap: 12,
    height: 64,
    justifyContent: "space-between",
    paddingLeft: 24,
    paddingRight: 8,
    paddingVertical: 8,
    width: "100%",
  },
  completedLabel: {
    color: semantics.accentForeground,
    flexShrink: 1,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.base,
  },
  undo: {
    alignItems: "center",
    backgroundColor: semantics.primary,
    borderRadius: 999,
    height: 48,
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  undoPressed: { backgroundColor: primitives.forest[900] },
  undoLabel: {
    color: semantics.accent,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.sm,
  },
})
