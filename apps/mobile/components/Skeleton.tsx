import { semantics } from "@kitchen-manager/design-tokens"
import { createContext, type ReactNode, useContext, useEffect, useRef, useState } from "react"
import { Animated, Easing, StyleSheet, View, type ViewStyle } from "react-native"
import { useReducedMotion } from "./motion"

// RN mirror of apps/web/src/components/skeleton.tsx — stands in for text or a
// picture that's still loading. Build a screen's loading state from the same
// boxes, paddings and heights as the screen itself, with these where the content
// goes, so nothing moves when it arrives. A soft pulse, which stops with reduced
// motion. Goes inside Loading.

const PulseContext = createContext<Animated.Value | null>(null)

export function Skeleton({ style }: { style?: ViewStyle }) {
  const pulse = useContext(PulseContext)
  return <Animated.View style={[styles.box, style, pulse && { opacity: pulse }]} />
}

// Wraps a screen's skeletons. They hold their space but stay unseen for the
// first 400ms, so a screen that loads quickly goes straight to its content.
export function Loading({ children }: { children: ReactNode }) {
  const calm = useReducedMotion()
  const [late, setLate] = useState(false)
  const pulse = useRef(new Animated.Value(1)).current
  useEffect(() => {
    const timer = setTimeout(() => setLate(true), 400)
    return () => clearTimeout(timer)
  }, [])
  useEffect(() => {
    if (!late || calm) return
    const to = (toValue: number) =>
      Animated.timing(pulse, {
        toValue,
        duration: 700,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      })
    const run = Animated.loop(Animated.sequence([to(0.5), to(1)]))
    run.start()
    return () => run.stop()
  }, [calm, late, pulse])
  return (
    <PulseContext value={pulse}>
      <View
        accessible
        accessibilityLabel="Loading"
        accessibilityState={{ busy: true }}
        style={late ? null : styles.unseen}
      >
        {children}
      </View>
    </PulseContext>
  )
}

const styles = StyleSheet.create({
  box: { backgroundColor: semantics.border, borderRadius: 6 },
  unseen: { opacity: 0 },
})
