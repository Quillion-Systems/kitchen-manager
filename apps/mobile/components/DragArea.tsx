import { primitives, semantics } from "@kitchen-manager/design-tokens"
import { GripVertical } from "lucide-react-native"
import {
  createContext,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import {
  Animated,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  PanResponder,
  type ScrollView,
  StyleSheet,
  Vibration,
  View,
  type ViewStyle,
} from "react-native"
import { EXIT, easeLayout, isCalm, SPRING } from "./motion"

// RN mirror of apps/web/src/components/drag-list.tsx — picking rows up and
// dropping them somewhere else, in the same list or another one. A finger holds a
// row first, so scrolling and swiping still work. On a DragGrip it drags at once.
//
// `useDragArea` keeps track. Put a DragArea around everything, a DropZone around
// each place a row can land and a DragRow around each row. While a row is held it
// stays where it is in the tree, out of sight (React Native stops sending touches
// to a view that goes away), and a DropGap shows where it would land.

export type Drag = {
  id: string
  zone: string
  // The row it lands in front of, or null for the end.
  before: string | null
  // Of the row, for the gap.
  height: number
}

type Rect = { x: number; y: number; width: number; height: number }
type Place = { ref: RefObject<View | null>; rect: Rect | null }
type Held = {
  drag: Drag
  // The finger now, and where on the row it took hold.
  x: number
  y: number
  dx: number
  dy: number
  // The row where it was.
  from: Rect
  frame: number
  looked: number
}

type Area = {
  lift: (id: string, x: number, y: number) => void
  move: (x: number, y: number) => void
  end: (drop: boolean) => void
  rows: Map<string, Place & { zone: string }>
  zones: Map<string, Place & { small: boolean }>
  gap: RefObject<View | null>
  // The touch started on a grip, so holding the row doesn't count.
  gripped: { current: boolean }
}
const AreaContext = createContext<Area | null>(null)
const HeldContext = createContext<string | null>(null)

const HOLD = 300
const SLOP = 8
const EDGE = 96
// How often to check what's under the finger, in ms.
const LOOK = 90

const measure = (place: Pick<Place, "ref">, done: (rect: Rect) => void) =>
  place.ref.current?.measureInWindow((x, y, width, height) => done({ x, y, width, height }))
const holds = (rect: Rect | null, x: number, y: number): rect is Rect =>
  !!rect && x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height

export function useDragArea(onDrop: (drag: Drag) => void) {
  const [drag, setDrag] = useState<Drag | null>(null)
  const [ghost, setGhost] = useState<{ id: string; rect: Rect } | null>(null)
  const drop = useRef(onDrop)
  drop.current = onDrop

  const root = useRef<View>(null)
  const scroll = useRef<ScrollView>(null)
  const scrolled = useRef(0)
  const at = useRef(new Animated.ValueXY()).current
  const scale = useRef(new Animated.Value(1)).current
  const fade = useRef(new Animated.Value(1)).current
  const held = useRef<Held | null>(null)

  const area = useMemo<Area>(() => {
    const rows: Area["rows"] = new Map()
    const zones: Area["zones"] = new Map()
    const gap: Area["gap"] = { current: null }
    let box: Rect = { x: 0, y: 0, width: 0, height: 0 }
    // From letting go until the row has landed.
    let landing = false
    const spring = (value: Animated.Value, toValue: number) =>
      Animated.spring(value, { toValue, ...SPRING, useNativeDriver: true }).start()

    function look(h: Held) {
      for (const place of [...rows.values(), ...zones.values()])
        measure(place, (rect) => {
          place.rect = rect
        })
      // The innermost place under the finger. Between places, it stays put.
      const under = [...zones]
        .filter(([, { rect }]) => holds(rect, h.x, h.y))
        .sort(([, a], [, b]) => (a.rect?.height ?? 0) - (b.rect?.height ?? 0))[0]
      if (!under) return
      const [zone, { small }] = under
      const middle = h.y - h.dy + h.from.height / 2
      const before =
        [...rows]
          .filter(([id, row]) => row.zone === zone && id !== h.drag.id && row.rect)
          .map(([id, { rect }]) => ({ id, y: (rect?.y ?? 0) + (rect?.height ?? 0) / 2 }))
          .sort((a, b) => a.y - b.y)
          .find((row) => row.y > middle)?.id ?? null
      if (zone === h.drag.zone && before === h.drag.before) return
      // Shrinks over a small target, like a day, so you can see where it goes.
      spring(scale, small ? 0.7 : 1.03)
      h.drag = { ...h.drag, zone, before }
      easeLayout()
      setDrag(h.drag)
    }

    const tick = () => {
      const h = held.current
      if (!h) return
      // Near the top or bottom, the page comes along.
      const top = h.y - box.y
      const bottom = box.y + box.height - h.y
      const by = top < EDGE ? top - EDGE : bottom < EDGE ? EDGE - bottom : 0
      if (by)
        scroll.current?.scrollTo({ y: Math.max(0, scrolled.current + by / 8), animated: false })
      const time = Date.now()
      if (time - h.looked > LOOK) {
        h.looked = time
        look(h)
      }
      h.frame = requestAnimationFrame(tick)
    }

    return {
      rows,
      zones,
      gap,
      gripped: { current: false },
      lift(id, x, y) {
        const row = rows.get(id)
        if (!row || held.current || landing) return
        measure({ ref: root }, (rect) => {
          box = rect
        })
        measure(row, (from) => {
          if (held.current) return
          const others = [...rows].filter(([, other]) => other.zone === row.zone)
          for (const [, other] of others)
            measure(other, (rect) => {
              other.rect = rect
            })
          const next = others
            .filter(([other, { rect }]) => other !== id && (rect?.y ?? 0) > from.y)
            .sort(([, a], [, b]) => (a.rect?.y ?? 0) - (b.rect?.y ?? 0))[0]
          const start: Drag = {
            id,
            zone: row.zone,
            before: next?.[0] ?? null,
            height: from.height,
          }
          held.current = {
            drag: start,
            x,
            y,
            dx: x - from.x,
            dy: y - from.y,
            from,
            looked: Date.now(),
            frame: 0,
          }
          at.setValue({ x: 0, y: 0 })
          fade.setValue(1)
          scale.setValue(1)
          spring(scale, 1.03)
          Vibration.vibrate(10)
          setDrag(start)
          setGhost({ id, rect: { ...from, x: from.x - box.x, y: from.y - box.y } })
          held.current.frame = requestAnimationFrame(tick)
        })
      },
      move(x, y) {
        const h = held.current
        if (!h) return
        h.x = x
        h.y = y
        at.setValue({ x: x - h.dx - h.from.x, y: y - h.dy - h.from.y })
      },
      end(dropped) {
        const h = held.current
        if (!h) return
        cancelAnimationFrame(h.frame)
        held.current = null
        landing = true
        const done = () => {
          landing = false
          setGhost(null)
          setDrag(null)
          if (dropped) drop.current(h.drag)
        }
        if (!dropped || isCalm()) return done()
        let to: Rect | null = null
        measure({ ref: gap }, (rect) => {
          to = rect
        })
        const spot = to as Rect | null
        spring(scale, spot ? 1 : 0.7)
        // Settles into its new place, or fades when that isn't on screen.
        if (!spot) {
          Animated.timing(fade, { toValue: 0, ...EXIT, useNativeDriver: true }).start(done)
          return
        }
        Animated.spring(at, {
          toValue: { x: spot.x - h.from.x, y: spot.y - h.from.y },
          ...SPRING,
          // Close enough to swap in the real row.
          restDisplacementThreshold: 0.5,
          restSpeedThreshold: 10,
          useNativeDriver: true,
        }).start(done)
      },
    }
  }, [at, fade, scale])

  useEffect(
    () => () => {
      if (held.current) cancelAnimationFrame(held.current.frame)
    },
    [],
  )

  return {
    drag,
    // For the ScrollView everything is in.
    scroll: {
      ref: scroll,
      scrollEnabled: !drag,
      scrollEventThrottle: 16,
      onScroll: ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
        scrolled.current = nativeEvent.contentOffset.y
      },
    },
    // For the DragArea.
    host: { area, root, ghost, at, scale, fade },
  }
}

export type DragAreaProps = {
  host: ReturnType<typeof useDragArea>["host"]
  // Draws the row that's held, which follows the finger.
  renderGhost: (id: string) => ReactNode
  style?: ViewStyle
  children: ReactNode
}

export function DragArea({ host, renderGhost, style, children }: DragAreaProps) {
  const { area, root, ghost, at, scale, fade } = host
  return (
    <AreaContext value={area}>
      <HeldContext value={ghost?.id ?? null}>
        <View ref={root} collapsable={false} style={style}>
          {children}
          {ghost ? (
            <Animated.View
              pointerEvents="none"
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={[
                styles.ghost,
                {
                  height: ghost.rect.height,
                  left: ghost.rect.x,
                  opacity: fade,
                  top: ghost.rect.y,
                  transform: [...at.getTranslateTransform(), { scale }],
                  width: ghost.rect.width,
                },
              ]}
            >
              {/* Drawn outside the area, so nothing in it counts as a row. */}
              <AreaContext value={null}>{renderGhost(ghost.id)}</AreaContext>
            </Animated.View>
          ) : null}
        </View>
      </HeldContext>
    </AreaContext>
  )
}

// A place a row can land.
export function DropZone({
  id,
  small = false,
  style,
  children,
}: {
  id: string
  // Too small to show the row in, like a day of the week.
  small?: boolean
  style?: ViewStyle | (ViewStyle | false | null | undefined)[]
  children: ReactNode
}) {
  const area = useContext(AreaContext)
  const ref = useRef<View>(null)
  useEffect(() => {
    if (!area) return
    const place = { ref, rect: null, small }
    area.zones.set(id, place)
    return () => {
      if (area.zones.get(id) === place) area.zones.delete(id)
    }
  }, [area, id, small])
  return (
    <View ref={ref} collapsable={false} style={style}>
      {children}
    </View>
  )
}

// Where the held row would land.
export function DropGap({ height, style }: { height: number; style?: ViewStyle }) {
  const area = useContext(AreaContext)
  return <View ref={area?.gap} collapsable={false} style={[styles.gap, style, { height }]} />
}

// A row that can be picked up by holding it.
export function DragRow({
  id,
  zone,
  hold = true,
  style,
  children,
}: {
  id: string
  // The DropZone it's in.
  zone: string
  // False for rows with fields in them, which only move by their grip.
  hold?: boolean
  style?: ViewStyle | (ViewStyle | false | null | undefined)[]
  children: ReactNode
}) {
  const area = useContext(AreaContext)
  const isHeld = useContext(HeldContext) === id && !!area
  const ref = useRef<View>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const from = useRef({ x: 0, y: 0 })
  // Picked up by holding, so this row follows the finger rather than its grip.
  const lifted = useRef(false)

  useEffect(() => {
    if (!area) return
    const place = { ref, rect: null, zone }
    area.rows.set(id, place)
    return () => {
      if (area.rows.get(id) === place) area.rows.delete(id)
    }
  }, [area, id, zone])
  useEffect(() => () => clearTimeout(timer.current), [])

  const pan = useMemo(() => {
    const end = (drop: boolean) => {
      clearTimeout(timer.current)
      if (lifted.current) area?.end(drop)
      lifted.current = false
    }
    return {
      end,
      // Takes over from what was pressed, so letting go isn't a press of it.
      ...PanResponder.create({
        onMoveShouldSetPanResponderCapture: () => lifted.current,
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (_, g) => area?.move(g.moveX, g.moveY),
        onPanResponderRelease: () => end(true),
        onPanResponderTerminate: () => end(false),
      }),
    }
  }, [area])

  return (
    <View
      ref={ref}
      collapsable={false}
      {...(hold ? pan.panHandlers : null)}
      onTouchStart={({ nativeEvent: { touches } }) => {
        clearTimeout(timer.current)
        const gripped = area?.gripped.current
        if (area) area.gripped.current = false
        const [touch] = touches
        if (!hold || !area || gripped || !touch || touches.length > 1) return
        const { pageX, pageY } = touch
        from.current = { x: pageX, y: pageY }
        timer.current = setTimeout(() => {
          lifted.current = true
          area.lift(id, pageX, pageY)
        }, HOLD)
      }}
      onTouchMove={({ nativeEvent: { touches } }) => {
        const [touch] = touches
        const { x, y } = from.current
        if (!touch || lifted.current) return
        if (Math.hypot(touch.pageX - x, touch.pageY - y) > SLOP) clearTimeout(timer.current)
      }}
      onTouchEnd={() => pan.end(true)}
      onTouchCancel={() => pan.end(false)}
      style={[style, isHeld && styles.held]}
    >
      {children}
    </View>
  )
}

export type DragGripProps = {
  // The DragRow it's in.
  id: string
  // What it moves, for screen readers.
  name: string
  // One place up or down, which screen readers offer as actions.
  onMove: (delta: -1 | 1) => void
}

// RN mirror of apps/web/src/components/drag-grip.tsx — shows that a row can be
// dragged, and is where to drag it from.
export function DragGrip({ id, name, onMove }: DragGripProps) {
  const area = useContext(AreaContext)
  const pan = useMemo(() => {
    let lifted = false
    const end = (drop: boolean) => {
      if (lifted) area?.end(drop)
      lifted = false
    }
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      // Not the list's scroll, nor the row's swipe.
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, g) => {
        if (!lifted) {
          if (Math.hypot(g.dx, g.dy) < 4) return
          lifted = true
          area?.lift(id, g.x0, g.y0)
        }
        area?.move(g.moveX, g.moveY)
      },
      onPanResponderRelease: () => end(true),
      onPanResponderTerminate: () => end(false),
    })
  }, [area, id])
  return (
    <View
      {...pan.panHandlers}
      // This hears of the touch before the row around it does.
      onTouchStart={() => {
        if (area) area.gripped.current = true
      }}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={`Move ${name}`}
      accessibilityActions={[
        { name: "decrement", label: "Move down" },
        { name: "increment", label: "Move up" },
      ]}
      onAccessibilityAction={({ nativeEvent }) =>
        onMove(nativeEvent.actionName === "increment" ? -1 : 1)
      }
      style={styles.grip}
    >
      <GripVertical size={20} color={semantics.mutedForeground} />
    </View>
  )
}

const styles = StyleSheet.create({
  gap: { backgroundColor: semantics.muted, borderRadius: 16 },
  ghost: {
    backgroundColor: semantics.surface,
    borderRadius: 16,
    elevation: 12,
    position: "absolute",
    shadowColor: primitives.forest[900],
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    zIndex: 30,
  },
  grip: { alignItems: "center", height: 44, justifyContent: "center", width: 36 },
  held: { left: 0, opacity: 0, position: "absolute", right: 0 },
})
