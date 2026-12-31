import { type ReactNode, useEffect, useRef, useState } from "react"
import {
  Animated,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  View,
  type ViewStyle,
} from "react-native"
import { ENTER, EXIT, FADE, isCalm, usePresence } from "./motion"

// The dimmed background and the way in and out, shared by Sheet and Dialog. Put
// it inside a Presence, so it can leave the way it came.
//
// Rule: every modal closes by pressing outside it. Build modals on this layer
// and it comes with it, which is why `onClose` can't be left out.
export type ModalLayerProps = {
  onClose: (() => void) | undefined
  // 0 is away and 1 is there. The panel moves with it.
  children: (at: Animated.Value) => ReactNode
  style?: ViewStyle
}

export function ModalLayer({ onClose, children, style }: ModalLayerProps) {
  const { present, gone } = usePresence()
  const at = useRef(new Animated.Value(0)).current
  const [visible, setVisible] = useState(true)
  const done = useRef(false)
  const finish = useRef(gone)
  finish.current = () => {
    if (done.current) return
    done.current = true
    gone()
  }

  useEffect(() => {
    if (present) {
      setVisible(true)
      Animated.timing(at, {
        toValue: 1,
        ...(isCalm() ? FADE : { ...ENTER, duration: 300 }),
        useNativeDriver: true,
      }).start()
      return
    }
    Keyboard.dismiss()
    let late: ReturnType<typeof setTimeout> | undefined
    Animated.timing(at, {
      toValue: 0,
      ...(isCalm() ? FADE : EXIT),
      useNativeDriver: true,
    }).start(() => {
      setVisible(false)
      // iOS can't open another modal until this one is dismissed, and says so in
      // onDismiss. The timer is there in case it never does.
      if (Platform.OS === "ios") late = setTimeout(() => finish.current(), 400)
      else finish.current()
    })
    return () => clearTimeout(late)
  }, [at, present])

  // With the keyboard up, the first press outside only puts it away.
  const press = () => {
    if (Keyboard.isVisible()) Keyboard.dismiss()
    else onClose?.()
  }
  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="none"
      onDismiss={() => finish.current()}
      onRequestClose={() => onClose?.()}
    >
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, styles.dim, { opacity: at }]}
      />
      <KeyboardAvoidingView behavior="padding" style={styles.fill}>
        <View pointerEvents={present ? "box-none" : "none"} style={[styles.fill, style]}>
          {/* Behind the panel, so pressing the panel never closes it. */}
          <Pressable
            accessible={false}
            importantForAccessibility="no"
            onPress={press}
            style={StyleSheet.absoluteFill}
          />
          {children(at)}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}

const styles = StyleSheet.create({
  dim: { backgroundColor: "rgba(19,36,26,0.55)" },
  fill: { flex: 1 },
})
