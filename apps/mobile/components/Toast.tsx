import { mobileFonts, primitives, semantics } from "@kitchen-manager/design-tokens"
import { type ReactNode, useEffect, useRef } from "react"
import { Animated, Easing, Pressable, StyleSheet, Text, View } from "react-native"
import { useReducedMotion } from "./motion"

export type ToastAction = {
  label: string
  onPress: () => void
}

export type ToastProps = {
  message: string
  // Leading glyph — the design uses a lime "✱" (Sparkles). Takes a ReactNode
  // so callers choose their own lucide icon.
  icon?: ReactNode
  action?: ToastAction
  // Closes by itself after this many ms. A bar under the message runs down with
  // it, and waits while a finger is on the toast.
  duration?: number
  onDismiss?: () => void
  testID?: string
  actionTestID?: string
}

export function Toast({
  message,
  icon,
  action,
  duration,
  onDismiss,
  testID,
  actionTestID,
}: ToastProps) {
  const left = useRef(new Animated.Value(1)).current
  const calm = useReducedMotion()
  const dismiss = useRef(onDismiss)
  dismiss.current = onDismiss
  const run = useRef((from: number, total: number) => {
    Animated.timing(left, {
      toValue: 0,
      duration: from * total,
      easing: Easing.linear,
      useNativeDriver: false,
    }).start(({ finished }) => {
      if (finished) dismiss.current?.()
    })
  }).current
  useEffect(() => {
    if (duration) run(1, duration)
    return () => left.stopAnimation()
  }, [duration, left, run])

  return (
    <View
      testID={testID}
      accessibilityLiveRegion="polite"
      onTouchStart={() => left.stopAnimation()}
      onTouchEnd={() => {
        if (duration) left.stopAnimation((now) => run(now, duration))
      }}
      style={[
        styles.toast,
        action ? styles.toastWithAction : styles.toastNoAction,
        duration ? styles.toastTimed : null,
      ]}
    >
      <View style={styles.line}>
        {icon ? <View style={styles.icon}>{icon}</View> : null}
        <Text style={styles.message} numberOfLines={2}>
          {message}
        </Text>
        {action ? (
          <Pressable
            testID={actionTestID}
            accessibilityRole="button"
            accessibilityLabel={action.label}
            onPress={action.onPress}
            style={({ pressed }) => [styles.action, pressed && styles.actionPressed]}
          >
            <Text style={styles.actionLabel}>{action.label}</Text>
          </Pressable>
        ) : null}
      </View>
      {duration ? (
        <View style={styles.track}>
          <Animated.View
            style={[
              styles.countdown,
              calm
                ? { opacity: left }
                : {
                    width: left.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }),
                  },
            ]}
          />
        </View>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  action: {
    alignItems: "center",
    backgroundColor: semantics.primary,
    borderRadius: 999,
    height: 40,
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  actionLabel: {
    color: semantics.accent,
    fontFamily: mobileFonts.sansBold,
    fontSize: 14,
  },
  actionPressed: { backgroundColor: primitives.forest[700] },
  countdown: {
    backgroundColor: semantics.accent,
    borderRadius: 999,
    height: "100%",
    width: "100%",
  },
  icon: { alignItems: "center", justifyContent: "center" },
  line: { alignItems: "center", flexDirection: "row", gap: 12, minHeight: 24 },
  message: {
    color: semantics.background,
    flexShrink: 1,
    fontFamily: mobileFonts.sansRegular,
    fontSize: 15,
  },
  toast: {
    backgroundColor: semantics.foreground,
    borderRadius: 999,
    elevation: 8,
    gap: 8,
    paddingLeft: 20,
    paddingVertical: 8,
    shadowColor: primitives.forest[900],
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.6,
    shadowRadius: 30,
  },
  // Pull the right edge tighter when the action button sits there, so it
  // doesn't float with extra space; use a symmetric 20px when there's no
  // button to balance against the left padding.
  toastNoAction: { paddingRight: 20 },
  toastTimed: { borderRadius: 24, paddingBottom: 12, paddingTop: 10 },
  toastWithAction: { paddingRight: 8 },
  track: { backgroundColor: semantics.primary, borderRadius: 999, height: 4, overflow: "hidden" },
})
