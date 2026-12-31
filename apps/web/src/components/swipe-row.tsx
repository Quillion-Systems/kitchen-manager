import type { LucideIcon } from "lucide-react"
import {
  animate,
  motion,
  type PanInfo,
  useIsPresent,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react"
import { type ReactNode, useEffect, useRef, useState } from "react"
import { EASE_OUT, FADE, SPRING } from "./motion"

// A list row with actions behind it, for phones. A short swipe leaves the
// buttons open, as the same pills used everywhere else; a long one runs the last action (the one at the screen's edge).
// Every action here must also be reachable without swiping.

export type SwipeAction = {
  label: string
  icon: LucideIcon
  tone: "delete" | "go" | "quiet"
  onSelect: () => void
  // The row leaves the list, so it slides off instead of springing back.
  removes?: boolean
}
export type SwipeRowProps = {
  // Behind the right edge, shown by swiping left. The last one is the main one.
  end?: ReadonlyArray<SwipeAction>
  // Behind the left edge, shown by swiping right. The first one is the main one.
  start?: ReadonlyArray<SwipeAction>
  // Opens a little once, to show there's something behind it.
  hint?: boolean
  // The row has space around it, so what's behind it gets round corners too.
  inset?: boolean
  enabled?: boolean
  className?: string
  children: ReactNode
}

const TONES = {
  delete: "bg-destructive text-destructive-foreground",
  go: "bg-accent text-accent-foreground",
  quiet: "bg-soft text-soft-foreground",
}
const PHONE = "(max-width: 767px)"

// How wide the pills are when none of them stretches.
const restWidth = (pane: HTMLElement) => {
  const min = pane.style.minWidth
  pane.style.minWidth = "0"
  const width = pane.offsetWidth
  pane.style.minWidth = min
  return width
}

let closeOpen: (() => void) | null = null

export function SwipeRow({
  end = [],
  start = [],
  hint = false,
  inset = false,
  enabled,
  className,
  children,
}: SwipeRowProps) {
  const phone = usePhone()
  const on = enabled ?? phone
  const calm = useReducedMotion()
  const present = useIsPresent()
  const box = useRef<HTMLDivElement>(null)
  const x = useMotionValue(0)
  const endWidth = useTransform(x, (v) => Math.max(0, -v))
  const startWidth = useTransform(x, (v) => Math.max(0, v))
  const shown = useTransform(x, (v) => (Math.abs(v) < 1 ? "hidden" : "visible"))
  // Only clips while open, so a menu on a resting row can hang below it.
  const overflow = useTransform(x, (v) => (Math.abs(v) < 1 ? "visible" : "clip"))
  const [past, setPast] = useState(false)
  const open = useRef(false)
  const startPane = useRef<HTMLDivElement>(null)
  const endPane = useRef<HTMLDivElement>(null)
  const fade = useTransform(x, [-72, -16, 16, 72], [1, 0, 0, 1])
  // The row lifts off with rounded corners, like a card.
  const corner = useTransform(x, [-24, 0, 24], [16, 0, 16])
  // Reaches a little under the row, to fill in behind its round corners.
  const back = useTransform(x, (v) => Math.abs(v) + 20)
  const backLeft = useTransform(x, (v) => (v < 0 ? "auto" : "0px"))
  const backRight = useTransform(x, (v) => (v < 0 ? "0px" : "auto"))
  // Falls on what's behind, so the row reads as sitting on top.
  const shadow = useTransform(
    x,
    [-24, 0, 24],
    ["0 0 14px rgba(0,0,0,0.35)", "0 0 0px rgba(0,0,0,0)", "0 0 14px rgba(0,0,0,0.35)"],
  )
  const dragged = useRef(false)

  const settle = (to: number) => animate(x, to, calm ? { duration: 0 } : SPRING)
  function close() {
    open.current = false
    if (closeOpen === close) closeOpen = null
    settle(0)
  }

  // Undo can bring a row back while it's still leaving.
  useEffect(() => {
    if (present) x.set(0)
  }, [present, x])
  useEffect(() => {
    if (!hint || !on || calm) return
    const run = animate(x, [0, -44, 0], {
      delay: 1,
      duration: 0.9,
      times: [0, 0.35, 1],
      ease: EASE_OUT,
    })
    return () => run.stop()
  }, [hint, on, calm, x])

  if (!on || end.length + start.length === 0) return <div className={className}>{children}</div>

  const width = () => box.current?.offsetWidth ?? 320
  const reach = (v: number) =>
    Math.abs(v) > width() * 0.55 && (v < 0 ? end.length : start.length) > 0
  function run(action: SwipeAction | undefined, side: 1 | -1) {
    if (!action) return
    open.current = false
    if (closeOpen === close) closeOpen = null
    if (!action.removes) {
      action.onSelect()
      settle(0)
      return
    }
    animate(x, side * width(), calm ? FADE : { duration: 0.18, ease: "easeOut" }).then(
      action.onSelect,
    )
  }
  function stop(_: unknown, info: PanInfo) {
    const v = x.get()
    setPast(false)
    if (reach(v)) {
      run(v < 0 ? end.at(-1) : start[0], v < 0 ? -1 : 1)
      return
    }
    const aim = v + info.velocity.x * 0.12
    const side = v < 0 ? end : start
    const rest = (v < 0 ? endPane : startPane).current
    if (side.length && rest && Math.abs(aim) > 46 && Math.sign(aim) === Math.sign(v)) {
      if (closeOpen !== close) closeOpen?.()
      closeOpen = close
      open.current = true
      settle(Math.sign(v) * restWidth(rest))
    } else close()
  }

  const pane = (actions: ReadonlyArray<SwipeAction>, side: 1 | -1) => {
    if (!actions.length) return null
    const main = side < 0 ? actions.length - 1 : 0
    return (
      <motion.div
        aria-hidden="true"
        style={{ width: side < 0 ? endWidth : startWidth, visibility: shown }}
        className={`absolute inset-y-0 overflow-hidden ${side < 0 ? "right-0" : "left-0"}`}
      >
        {/* Sits still at the edge while the row slides off it. Past its own width the main pill stretches. */}
        <motion.div
          ref={side < 0 ? endPane : startPane}
          style={{ opacity: fade }}
          className={`absolute inset-y-0 flex w-max min-w-full px-1 ${side < 0 ? "right-0" : "left-0"}`}
        >
          {actions.map((a, i) => (
            <button
              key={a.label}
              type="button"
              tabIndex={-1}
              onClick={() => run(a, side)}
              // The whole height of the row takes the tap, not just the pill.
              className={`flex items-center overflow-hidden transition-[max-width,opacity,padding] duration-150 ease-out ${i === main ? "flex-1 px-1" : past ? "max-w-0 px-0 opacity-0" : "max-w-40 px-1"}`}
            >
              <span
                className={`flex h-9 w-full items-center justify-center gap-1.5 rounded-full px-3.5 text-sm font-bold whitespace-nowrap ${TONES[a.tone]}`}
              >
                <a.icon aria-hidden="true" className="size-4 shrink-0" />
                {a.label}
              </span>
            </button>
          ))}
        </motion.div>
      </motion.div>
    )
  }

  return (
    <motion.div ref={box} style={{ overflow }} className={`relative ${inset ? "rounded-2xl" : ""}`}>
      <motion.div
        aria-hidden="true"
        style={{ width: back, left: backLeft, right: backRight, visibility: shown }}
        className="absolute inset-y-0 bg-primary"
      />
      {pane(start, 1)}
      {pane(end, -1)}
      <motion.div
        drag="x"
        dragDirectionLock
        dragMomentum={false}
        dragConstraints={{ left: end.length ? -1000 : 0, right: start.length ? 1000 : 0 }}
        dragElastic={0.08}
        style={{ x, borderRadius: corner, overflow, boxShadow: shadow }}
        onPointerDownCapture={() => {
          dragged.current = false
          if (closeOpen && closeOpen !== close) closeOpen()
        }}
        onDragStart={() => {
          dragged.current = true
        }}
        onDrag={() => {
          const now = reach(x.get())
          if (now !== past) setPast(now)
        }}
        onDragEnd={stop}
        onClickCapture={(event) => {
          // Letting go of a swipe, or tapping an open row, isn't a tap on the row.
          if (!dragged.current && !open.current) return
          event.preventDefault()
          event.stopPropagation()
          if (!dragged.current) close()
          dragged.current = false
        }}
        className={`relative select-none [&_img]:pointer-events-none ${className ?? ""}`}
      >
        {children}
      </motion.div>
    </motion.div>
  )
}

export function usePhone() {
  const [phone, setPhone] = useState(
    () => typeof matchMedia !== "undefined" && matchMedia(PHONE).matches,
  )
  useEffect(() => {
    const query = matchMedia(PHONE)
    const read = () => setPhone(query.matches)
    query.addEventListener("change", read)
    return () => query.removeEventListener("change", read)
  }, [])
  return phone
}
