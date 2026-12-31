import { primitives, semantics } from "@kitchen-manager/design-tokens"
import { X } from "lucide-react-native"
import { type ReactNode, useEffect, useRef } from "react"
import { Animated, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { ActionBar } from "./ActionSlot"
import { IconButton, iconButtonIconColor } from "./IconButton"
import { ENTER, EXIT, FADE, isCalm, Presence, usePresence } from "./motion"
import { useBackButton } from "./Sheet"

// RN mirror of apps/web/src/components/drawer.tsx — details beside a list, from
// the right edge of a tablet. The screen behind stays visible and usable:
// pressing another row swaps what's shown. Put it last in a view that fills the
// screen.
export type DrawerProps = {
  open: boolean
  label: string
  onClose: () => void
  children: ReactNode
}

export function Drawer({ open, ...rest }: DrawerProps) {
  return <Presence>{open ? <Panel key="drawer" {...rest} /> : null}</Presence>
}

function Panel({ label, onClose, children }: Omit<DrawerProps, "open">) {
  const { present, gone } = usePresence()
  const insets = useSafeAreaInsets()
  const screen = useWindowDimensions().width
  const width = Math.min(screen >= 1280 ? 520 : 400, screen)
  const at = useRef(new Animated.Value(0)).current
  const finish = useRef(gone)
  finish.current = gone
  useBackButton(present, onClose)
  useEffect(() => {
    Animated.timing(at, {
      toValue: present ? 1 : 0,
      ...(isCalm() ? FADE : present ? { ...ENTER, duration: 300 } : { ...EXIT, duration: 180 }),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished && !present) finish.current()
    })
  }, [at, present])
  const x = at.interpolate({ inputRange: [0, 1], outputRange: [width, 0] })
  return (
    <Animated.View
      accessibilityLabel={label}
      style={[
        styles.panel,
        { paddingTop: insets.top, width },
        isCalm() ? { opacity: at } : { transform: [{ translateX: x }] },
      ]}
    >
      <ActionBar
        bar={(slot) => (
          <View style={styles.bar}>
            {slot}
            <IconButton variant="soft" size="sm" accessibilityLabel="Close" onPress={onClose}>
              <X size={16} color={iconButtonIconColor.soft} />
            </IconButton>
          </View>
        )}
      >
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: 32 + insets.bottom }]}>
          {children}
        </ScrollView>
      </ActionBar>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  bar: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    justifyContent: "flex-end",
    paddingHorizontal: 24,
    paddingTop: 20,
  },
  content: { paddingHorizontal: 24, paddingTop: 12 },
  panel: {
    backgroundColor: semantics.surface,
    borderLeftColor: semantics.border,
    borderLeftWidth: 1,
    bottom: 0,
    elevation: 12,
    position: "absolute",
    right: 0,
    shadowColor: primitives.forest[900],
    shadowOffset: { width: -12, height: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    top: 0,
    zIndex: 20,
  },
})
