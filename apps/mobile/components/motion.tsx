import {
  createContext,
  isValidElement,
  type ReactElement,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react"
import {
  AccessibilityInfo,
  Animated,
  Easing,
  LayoutAnimation,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from "react-native"

// RN mirror of apps/web/src/components/motion.tsx — how things move, in one
// place, with React Native's own Animated.
//
// - Anything dragged or toggled settles on SPRING.
// - Anything entering eases out; anything leaving fades fast.
// - With reduced motion on, slides and zooms become a short fade.

export const SPRING = { stiffness: 400, damping: 28, mass: 1 } as const
export const EASE_OUT = Easing.bezier(0.22, 1, 0.36, 1)
export const ENTER = { duration: 240, easing: EASE_OUT } as const
export const EXIT = { duration: 150, easing: Easing.in(Easing.ease) } as const
export const FADE = { duration: 120, easing: Easing.linear } as const
const STAGGER = 40
// Rows past this one start together, so a long list doesn't trickle in for seconds.
const STAGGER_LIMIT = 12

/* ── Reduced motion ──────────────────────────────────────────────── */

let calm = false
const listeners = new Set<() => void>()
const setCalm = (next: boolean) => {
  calm = next
  for (const listener of listeners) listener()
}
AccessibilityInfo.isReduceMotionEnabled().then(setCalm, () => {})
AccessibilityInfo.addEventListener("reduceMotionChanged", setCalm)

export const isCalm = () => calm
export const useReducedMotion = () =>
  useSyncExternalStore((listener) => {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }, isCalm)

/* ── Leaving ─────────────────────────────────────────────────────── */

type PresenceState = { present: boolean; gone: () => void }
const PresenceContext = createContext<PresenceState>({ present: true, gone: () => {} })

// Whether this is still wanted, and what to call once it has left.
export const usePresence = () => useContext(PresenceContext)

// Keeps its child on screen until it has left the way it came. The child calls
// `gone` from usePresence when it's done, as Sheet and Dialog do. A child with
// another key waits for the one before it: iOS shows one modal at a time.
export function Presence({ children }: { children: ReactNode }) {
  const outer = usePresence()
  const next = isValidElement(children) ? children : null
  const [shown, setShown] = useState<ReactElement | null>(next)
  const same = !!next && !!shown && next.key === shown.key && next.type === shown.type
  // Keeps the last of it, to show while it leaves.
  const last = useRef(shown)
  if (same) last.current = next
  if (!shown && next) {
    last.current = next
    setShown(next)
  }
  const wanted = useRef(next)
  wanted.current = next
  const leaving = !same
  const state = useMemo<PresenceState>(
    () => ({
      present: !leaving && outer.present,
      gone: () => {
        if (!leaving) return outer.gone()
        last.current = wanted.current
        setShown(wanted.current)
      },
    }),
    [leaving, outer],
  )
  return shown ? <PresenceContext value={state}>{last.current}</PresenceContext> : null
}

/* ── Lists ───────────────────────────────────────────────────────── */

// Eases the next change of layout: a new row opens a gap, a removed one closes
// it, and a section grows. Call it right before the change.
export function easeLayout() {
  if (calm) return
  LayoutAnimation.configureNext({
    duration: 260,
    create: { type: "easeOut", property: "opacity" },
    update: { type: "easeInEaseOut" },
    delete: { type: "easeOut", property: "opacity", duration: 150 },
  })
}

// Eases a list's rows when the ones in it change. `filter` is what narrows the
// list (a search): when that changes, rows switch at once, so typing stays quick.
export function useEaseRows(ids: ReadonlyArray<string>, filter = "") {
  const now = ids.join()
  const last = useRef({ now, filter })
  // During render, because it has to be set before the new rows are laid out.
  if (last.current.now !== now) {
    if (last.current.filter === filter) easeLayout()
    last.current.now = now
  }
  last.current.filter = filter
}

// Rises in once, one row after the other. Rows that come later (scrolled to, or
// added) are there at once.
export function Cascade({
  index = 0,
  children,
  style,
}: {
  index?: number
  children: ReactNode
  style?: StyleProp<ViewStyle>
}) {
  const list = useContext(CascadeContext)
  const [enter] = useState(() => list?.current === true)
  const at = useRef(new Animated.Value(enter ? 0 : 1)).current
  useEffect(() => {
    if (!enter) return
    const run = Animated.timing(at, {
      toValue: 1,
      ...(calm ? FADE : ENTER),
      delay: calm ? 0 : Math.min(index, STAGGER_LIMIT) * STAGGER,
      useNativeDriver: true,
    })
    run.start()
    return () => run.stop()
  }, [at, enter, index])
  const y = at.interpolate({ inputRange: [0, 1], outputRange: [calm ? 0 : 10, 0] })
  return (
    <Animated.View style={[style, { opacity: at, transform: [{ translateY: y }] }]}>
      {children}
    </Animated.View>
  )
}

const CascadeContext = createContext<{ current: boolean } | null>(null)

// Around a list whose rows are Cascades.
export function CascadeList({ children }: { children: ReactNode }) {
  const first = useRef(true)
  useEffect(() => {
    // A virtualized list draws its first rows over a few frames.
    const timer = setTimeout(() => {
      first.current = false
    }, 300)
    return () => clearTimeout(timer)
  }, [])
  return <CascadeContext value={first}>{children}</CascadeContext>
}

// Fades in when it first shows. Give it a `key` to do it again.
export function FadeIn({
  from = {},
  children,
  style,
}: {
  // Where it slides in from.
  from?: { x?: number; y?: number }
  children: ReactNode
  style?: StyleProp<ViewStyle>
}) {
  const at = useRef(new Animated.Value(0)).current
  useEffect(() => {
    Animated.timing(at, { toValue: 1, ...ENTER, useNativeDriver: true }).start()
  }, [at])
  const slide = (by = 0) => at.interpolate({ inputRange: [0, 1], outputRange: [calm ? 0 : by, 0] })
  return (
    <Animated.View
      style={[
        style,
        { opacity: at, transform: [{ translateX: slide(from.x) }, { translateY: slide(from.y) }] },
      ]}
    >
      {children}
    </Animated.View>
  )
}

/* ── Sliding highlight behind the picked option ──────────────────── */

type Slot = { x: number; width: number }

// `measure(key)` goes on each option's onLayout. `slider` is the position and
// width to give the highlight, or null until the picked option is laid out.
export function useSlider(active: string) {
  const slots = useRef(new Map<string, Slot>()).current
  const x = useRef(new Animated.Value(0)).current
  const width = useRef(new Animated.Value(0)).current
  const [ready, setReady] = useState(false)
  const placed = useRef(false)

  const still = ({ x: left, width: wide }: Slot) => {
    x.setValue(left)
    width.setValue(wide)
    placed.current = true
    setReady(true)
  }
  const measure = (key: string) => (event: LayoutChangeEvent) => {
    const { x: left, width: wide } = event.nativeEvent.layout
    const before = slots.get(key)
    slots.set(key, { x: left, width: wide })
    // The first time, and when the row changes size, it's simply there.
    if (key === active && (!placed.current || before?.x !== left || before.width !== wide))
      still({ x: left, width: wide })
  }
  useEffect(() => {
    const to = slots.get(active)
    if (!to || !placed.current) return
    if (calm) {
      x.setValue(to.x)
      width.setValue(to.width)
      return
    }
    Animated.parallel([
      Animated.spring(x, { toValue: to.x, ...SPRING, useNativeDriver: false }),
      Animated.spring(width, { toValue: to.width, ...SPRING, useNativeDriver: false }),
    ]).start()
  }, [active, slots, x, width])
  return { measure, slider: ready ? { transform: [{ translateX: x }], width } : null }
}

// 0 to 1 as something is switched on, on SPRING.
export function useToggle(on: boolean) {
  const at = useRef(new Animated.Value(on ? 1 : 0)).current
  useEffect(() => {
    if (calm) at.setValue(on ? 1 : 0)
    else Animated.spring(at, { toValue: on ? 1 : 0, ...SPRING, useNativeDriver: true }).start()
  }, [at, on])
  return at
}
