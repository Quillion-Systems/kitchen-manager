import { isValidElement, type ReactNode, useEffect, useRef, useState } from "react"
import { Animated, StyleSheet, View } from "react-native"
import { ENTER, EXIT, FADE, isCalm } from "./motion"

// RN mirror of apps/web/src/components/toast-area.tsx — where a screen's Toast
// floats, over the bottom of it. A toast rises in and fades away. Give each
// message its own `key`, so a new one comes in fresh and its countdown starts
// again. Put it last in a view that fills the screen.
export function ToastArea({ children }: { children?: ReactNode }) {
  const next = isValidElement(children) ? children : null
  // Keeps the last one, to show while it fades.
  const [shown, setShown] = useState(next)
  if (next && next !== shown) setShown(next)
  const at = useRef(new Animated.Value(0)).current
  const key = next ? (next.key ?? "toast") : null
  useEffect(() => {
    if (key === null) {
      Animated.timing(at, { toValue: 0, ...EXIT, useNativeDriver: true }).start(({ finished }) => {
        if (finished) setShown(null)
      })
      return
    }
    at.setValue(0)
    Animated.timing(at, {
      toValue: 1,
      ...(isCalm() ? FADE : ENTER),
      useNativeDriver: true,
    }).start()
  }, [at, key])
  if (!shown) return null
  const y = at.interpolate({ inputRange: [0, 1], outputRange: [isCalm() ? 0 : 20, 0] })
  return (
    <View pointerEvents="box-none" style={styles.area}>
      <Animated.View
        pointerEvents={next ? "auto" : "none"}
        style={[styles.toast, { opacity: at, transform: [{ translateY: y }] }]}
      >
        {shown}
      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  area: { alignItems: "center", bottom: 16, left: 12, position: "absolute", right: 12 },
  toast: { maxWidth: "100%" },
})
