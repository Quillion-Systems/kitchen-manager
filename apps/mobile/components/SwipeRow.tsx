import { mobileFonts, semantics } from "@kitchen-manager/design-tokens"
import type { LucideIcon } from "lucide-react-native"
import { type ReactNode, useEffect, useRef, useState } from "react"
import {
  Animated,
  type LayoutChangeEvent,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from "react-native"
import { usePhone } from "./layout"
import { EASE_OUT, EXIT, isCalm, SPRING } from "./motion"

// RN mirror of apps/web/src/components/swipe-row.tsx — a list row with actions
// behind it, for phones. A short swipe leaves the buttons open. A long one runs
// the main action, the one at the screen's edge.
// Every action here must also be reachable without swiping.

export type SwipeAction = {
  label: string
  icon: LucideIcon
  tone: "delete" | "go" | "quiet"
  onSelect: () => void
  // The row leaves the list, so it slides off instead of springing back.
  removes?: boolean
}
export type SwipeActions = {
  // Behind the right edge, shown by swiping left. The last one is the main one.
  end?: ReadonlyArray<SwipeAction>
  // Behind the left edge, shown by swiping right. The first one is the main one.
  start?: ReadonlyArray<SwipeAction>
}
export type SwipeRowProps = SwipeActions & {
  // Opens a little once, to show there's something behind it.
  hint?: boolean
  // The row has space around it, so what's behind it gets round corners too.
  inset?: boolean
  enabled?: boolean
  // The row's own look. It needs a background, to cover what's behind it.
  style?: ViewStyle
  children: ReactNode
}

const TONES = {
  delete: { backgroundColor: semantics.destructive, color: semantics.destructiveForeground },
  go: { backgroundColor: semantics.accent, color: semantics.accentForeground },
  quiet: { backgroundColor: semantics.soft, color: semantics.softForeground },
}
// How far a row follows when there's nothing on that side.
const ELASTIC = 0.08

// The row that's open. Touching another one closes it.
let closeOpen: (() => void) | null = null

export function SwipeRow({
  end = [],
  start = [],
  hint = false,
  inset = false,
  enabled,
  style,
  children,
}: SwipeRowProps) {
  const phone = usePhone()
  const on = (enabled ?? phone) && end.length + start.length > 0
  const x = useRef(new Animated.Value(0)).current
  const [past, setPast] = useState(false)
  const [open, setOpen] = useState(false)
  const width = useRef(320)
  // How wide the buttons are at rest, on each side.
  const rest = useRef({ start: 0, end: 0 })
  const [measured, setMeasured] = useState({ start: 0, end: 0 })

  const settle = (to: number, velocity = 0) => {
    if (isCalm()) x.setValue(to)
    else Animated.spring(x, { toValue: to, velocity, ...SPRING, useNativeDriver: false }).start()
  }
  const close = useRef(() => {
    if (closeOpen === close) closeOpen = null
    setOpen(false)
    settle(0)
  }).current
  useEffect(
    () => () => {
      if (closeOpen === close) closeOpen = null
    },
    [close],
  )

  function run(action: SwipeAction | undefined, side: 1 | -1) {
    if (!action) return
    if (closeOpen === close) closeOpen = null
    setOpen(false)
    if (!action.removes) {
      action.onSelect()
      settle(0)
      return
    }
    Animated.timing(x, {
      toValue: side * width.current,
      ...EXIT,
      easing: EASE_OUT,
      useNativeDriver: false,
    }).start(() => {
      action.onSelect()
      // In case it stays, e.g. when removing it asks first or fails.
      setTimeout(() => settle(0), 600)
    })
  }

  // The latest of everything the gesture needs, which is only set up once.
  const now = useRef({ end, start, run, on })
  now.current = { end, start, run, on }
  const from = useRef(0)
  const at = useRef(0)
  const wasPast = useRef(false)
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponderCapture: () => {
        if (closeOpen && closeOpen !== close) closeOpen()
        return false
      },
      onMoveShouldSetPanResponder: (_, g) =>
        now.current.on && Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy) * 1.4,
      // Once it's sliding, a list that scrolls doesn't get it back.
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        x.stopAnimation((value) => {
          from.current = value
        })
      },
      onPanResponderMove: (_, g) => {
        const to = from.current + g.dx
        const side = to < 0 ? now.current.end : now.current.start
        at.current = side.length ? to : to * ELASTIC
        x.setValue(at.current)
        const far = side.length > 0 && Math.abs(to) > width.current * 0.55
        if (far !== wasPast.current) {
          wasPast.current = far
          setPast(far)
        }
      },
      onPanResponderRelease: (_, g) => finish(g.vx),
      onPanResponderTerminate: () => close(),
    }),
  ).current
  function finish(velocity: number) {
    const v = at.current
    const sign = v < 0 ? -1 : 1
    const side = v < 0 ? now.current.end : now.current.start
    setPast(false)
    if (wasPast.current) {
      wasPast.current = false
      now.current.run(v < 0 ? side.at(-1) : side[0], sign)
      return
    }
    const aim = v + velocity * 120
    if (!side.length || Math.abs(aim) <= 46 || Math.sign(aim) !== sign) return close()
    closeOpen = close
    setOpen(true)
    settle(sign * (v < 0 ? rest.current.end : rest.current.start), velocity)
  }

  useEffect(() => {
    if (!hint || !on || isCalm()) return
    const to = (toValue: number, duration: number) =>
      Animated.timing(x, { toValue, duration, easing: EASE_OUT, useNativeDriver: false })
    const nudge = Animated.sequence([Animated.delay(1000), to(-44, 320), to(0, 580)])
    nudge.start()
    return () => nudge.stop()
  }, [hint, on, x])

  if (!on) return <View style={style}>{children}</View>

  // The row lifts off with rounded corners, like a card.
  const corner = x.interpolate({
    inputRange: [-24, 0, 24],
    outputRange: [16, 0, 16],
    extrapolate: "clamp",
  })
  const shown = x.interpolate({
    inputRange: [-72, -16, 16, 72],
    outputRange: [1, 0, 0, 1],
    extrapolate: "clamp",
  })
  const behind = x.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: [1, 0, 1],
    extrapolate: "clamp",
  })
  const pane = (actions: ReadonlyArray<SwipeAction>, side: 1 | -1) => {
    if (!actions.length) return null
    const name = side < 0 ? "end" : "start"
    const main = side < 0 ? actions.length - 1 : 0
    // Past the buttons' own width, the main one stretches.
    const room = x.interpolate({
      inputRange: side < 0 ? [-1000, 0] : [0, 1000],
      outputRange: side < 0 ? [1000, 0] : [0, 1000],
      extrapolate: "clamp",
    })
    // They sit still at the edge while the row slides off them.
    const least = measured[name]
    const wide = x.interpolate({
      inputRange: side < 0 ? [-1000, -least - 1, 0] : [0, least + 1, 1000],
      outputRange: side < 0 ? [1000, least, least] : [least, least, 1000],
      extrapolate: "clamp",
    })
    return (
      <Animated.View
        style={[styles.pane, side < 0 ? styles.paneEnd : styles.paneStart, { width: room }]}
      >
        <Animated.View
          style={[
            styles.buttons,
            side < 0 ? styles.paneEnd : styles.paneStart,
            { opacity: shown, width: wide },
          ]}
        >
          {actions.map((action, i) =>
            past && i !== main ? null : (
              <Pressable
                key={action.label}
                onPress={() => run(action, side)}
                // The whole height of the row takes the press, not just the pill.
                style={[styles.button, i === main && styles.buttonMain]}
              >
                <Pill action={action} />
              </Pressable>
            ),
          )}
        </Animated.View>
      </Animated.View>
    )
  }

  // Measures how wide the buttons are when none of them stretches.
  const sizer = (actions: ReadonlyArray<SwipeAction>, name: "start" | "end") => (
    <View
      onLayout={({ nativeEvent }: LayoutChangeEvent) => {
        rest.current[name] = nativeEvent.layout.width
        setMeasured({ ...rest.current })
      }}
      style={[styles.buttons, styles.sizer]}
    >
      {actions.map((action) => (
        <Pill key={action.label} action={action} />
      ))}
    </View>
  )

  return (
    <View
      onLayout={({ nativeEvent }) => {
        width.current = nativeEvent.layout.width
      }}
      style={[styles.root, inset && styles.inset]}
    >
      <Animated.View
        // For screen readers, the same actions are behind a press of the row.
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[StyleSheet.absoluteFill, styles.back, { opacity: behind }]}
      >
        {sizer(start, "start")}
        {sizer(end, "end")}
        {pane(start, 1)}
        {pane(end, -1)}
      </Animated.View>
      <Animated.View
        {...pan.panHandlers}
        style={[style, styles.row, { borderRadius: corner, transform: [{ translateX: x }] }]}
      >
        {children}
        {/* Pressing an open row closes it. */}
        {open ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close"
            onPress={close}
            style={StyleSheet.absoluteFill}
          />
        ) : null}
      </Animated.View>
    </View>
  )
}

function Pill({ action: { label, icon: Icon, tone } }: { action: SwipeAction }) {
  const { backgroundColor, color } = TONES[tone]
  return (
    <View style={[styles.pill, { backgroundColor }]}>
      <Icon size={16} color={color} />
      <Text numberOfLines={1} style={[styles.label, { color }]}>
        {label}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  back: { backgroundColor: semantics.primary },
  button: { justifyContent: "center", paddingHorizontal: 4 },
  buttonMain: { flexGrow: 1 },
  buttons: { bottom: 0, flexDirection: "row", paddingHorizontal: 4, position: "absolute", top: 0 },
  inset: { borderRadius: 16 },
  label: { fontFamily: mobileFonts.sansBold, fontSize: 14 },
  pane: { bottom: 0, overflow: "hidden", position: "absolute", top: 0 },
  paneEnd: { right: 0 },
  paneStart: { left: 0 },
  pill: {
    alignItems: "center",
    borderRadius: 999,
    flexDirection: "row",
    gap: 6,
    height: 36,
    justifyContent: "center",
    paddingHorizontal: 14,
  },
  root: { overflow: "hidden" },
  row: { overflow: "hidden" },
  sizer: { gap: 8, opacity: 0, paddingHorizontal: 8 },
})
