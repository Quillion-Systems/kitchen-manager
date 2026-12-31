import {
  AnimatePresence,
  animate,
  type HTMLMotionProps,
  motion,
  useIsPresent,
  useReducedMotion,
} from "motion/react"
import {
  createContext,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react"
import { flushSync } from "react-dom"

// How things move, in one place.
//
// - Anything dragged or toggled settles on SPRING.
// - Anything entering eases out; anything leaving fades fast.
// - With reduced motion on, slides and zooms become a short fade.

export const SPRING = { type: "spring", stiffness: 400, damping: 28 } as const
export const EASE_OUT = [0.22, 1, 0.36, 1] as const
export const ENTER = { duration: 0.24, ease: EASE_OUT } as const
export const EXIT = { duration: 0.15, ease: "easeIn" } as const
export const FADE = { duration: 0.12, ease: "linear" } as const
const STAGGER = 0.04
// Rows past this one start together, so a long list doesn't trickle in for seconds.
const STAGGER_LIMIT = 12

// Changes screen without replaying the entrance of lists that were already
// there, then puts the page where `after` says.
let returning = false
export function swapScreen(update: () => void, after?: () => void) {
  returning = true
  try {
    flushSync(update)
  } finally {
    returning = false
  }
  after?.()
}

/* ── Dialogs ─────────────────────────────────────────────────────── */

// A panel's entrance: a short rise, or a fade with reduced motion.
export const PANEL_ENTER = {
  initial: { opacity: 0, y: 12, scale: 0.98 },
  animate: { opacity: 1, y: 0, scale: 1 },
  transition: ENTER,
} as const

// Set while one dialog replaces another, so the dimmed background doesn't blink.
let swapping = false
export const setSwapping = (value: boolean) => {
  swapping = value
}

// The dimmed background and the panel's exit, shared by Dialog and Sheet.
//
// Rule: every modal closes by pressing outside it. Build modals on this layer
// and it comes with it, which is why `onClose` can't be left out.
export function ModalLayer({
  children,
  className,
  onClose,
}: {
  children: ReactNode
  className?: string
  onClose: (() => void) | undefined
}) {
  const present = useIsPresent()
  const layer = useRef<HTMLDivElement>(null)
  const typing = useRef(false)
  // The phone's keyboard covers the page rather than resizing it, so the modal
  // moves up to sit in what's left.
  useEffect(() => {
    const view = window.visualViewport
    if (!view) return
    const place = () => {
      const el = layer.current
      if (!el) return
      typing.current = window.innerHeight - view.height * view.scale > 120
      el.style.top = typing.current ? `${view.offsetTop}px` : ""
      el.style.bottom = typing.current ? "auto" : ""
      el.style.height = typing.current ? `${view.height}px` : ""
      if (typing.current) el.style.setProperty("--room", `${view.height - 8}px`)
      else el.style.removeProperty("--room")
      if (typing.current) document.activeElement?.scrollIntoView({ block: "nearest" })
    }
    place()
    view.addEventListener("resize", place)
    view.addEventListener("scroll", place)
    return () => {
      view.removeEventListener("resize", place)
      view.removeEventListener("scroll", place)
    }
  }, [])
  // With the keyboard up, the first press outside only puts it away.
  const press = () => {
    if (typing.current && document.activeElement instanceof HTMLElement)
      document.activeElement.blur()
    else onClose?.()
  }
  const [enterDim] = useState(() => (swapping ? 1 : 0))
  return (
    <motion.div
      ref={layer}
      data-modal
      className={`fixed inset-0 z-50 flex ${className ?? ""}`}
      inert={!present}
      variants={{ out: () => ({ opacity: 0, transition: swapping ? { duration: 0 } : EXIT }) }}
      exit="out"
    >
      <motion.div
        aria-hidden="true"
        className="absolute inset-0 bg-foreground/55"
        initial={{ opacity: enterDim }}
        animate={{ opacity: 1 }}
        transition={ENTER}
      />
      {/* A button, so a drag that starts inside the modal and ends out here doesn't close it. */}
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close"
        data-no-tip
        onClick={press}
        className="absolute inset-0 cursor-default"
      />
      {children}
    </motion.div>
  )
}
export const PANEL_EXIT = { opacity: 0, scale: 0.95, transition: EXIT }

// Eases to its new height when what's inside changes, so a sheet grows and
// shrinks smoothly. The height is only fixed while it moves.
export function EaseHeight({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const calm = useReducedMotion()
  useLayoutEffect(() => {
    const box = ref.current
    if (!box || calm) return
    let run: ReturnType<typeof animate> | undefined
    let to = box.offsetHeight
    const rest = () => {
      run = undefined
      box.style.height = ""
      box.style.overflow = ""
    }
    // Runs after a change and before it's painted.
    const watch = new MutationObserver(() => {
      const from = run ? box.offsetHeight : to
      const held = box.style.height
      box.style.height = ""
      const next = box.offsetHeight
      if (next === to) {
        box.style.height = held
        return
      }
      to = next
      run?.stop()
      box.style.height = `${from}px`
      box.style.overflow = "clip"
      run = animate(
        box,
        { height: [from, next] },
        { duration: 0.28, ease: EASE_OUT, onComplete: rest },
      )
    })
    // Things inside that ease by themselves (a section opening) are followed, not chased.
    const follow = new ResizeObserver(() => {
      if (!run) to = box.offsetHeight
    })
    follow.observe(box)
    watch.observe(box, { childList: true, characterData: true, subtree: true })
    return () => {
      watch.disconnect()
      follow.disconnect()
      run?.stop()
    }
  }, [calm])
  // The side padding keeps focus rings from being cut off on the way.
  return (
    <div ref={ref} className="-mx-5 -my-1 flex min-h-0 shrink flex-col gap-4 px-5 py-1">
      {children}
    </div>
  )
}

/* ── Lists ───────────────────────────────────────────────────────── */

type ListState = { first: RefObject<boolean>; still: RefObject<boolean> }
const ListContext = createContext<ListState | null>(null)

// Rows cascade in on load. After that a new row opens a gap and a removed one
// closes it, so the rest slide instead of jumping. `filter` is what narrows the
// list (a search): when it changes, rows switch at once, so typing stays quick.
export function MotionList({ children, filter = "" }: { children: ReactNode; filter?: string }) {
  const first = useRef(!returning)
  const still = useRef(returning)
  const last = useRef(filter)
  still.current = returning || last.current !== filter
  useEffect(() => {
    first.current = false
    last.current = filter
  }, [filter])
  return (
    <ListContext value={{ first, still }}>
      <AnimatePresence custom={still.current}>{children}</AnimatePresence>
    </ListContext>
  )
}

type ItemProps = Omit<
  HTMLMotionProps<"li">,
  "initial" | "animate" | "exit" | "variants" | "children"
> & {
  // Place in the list, for the cascade.
  index?: number
  // Give this too when rows can change places: a new number slides the row there.
  order?: number
  as?: "li" | "div" | "section"
  children?: ReactNode
}
export function MotionItem({
  index = 0,
  order,
  as = "li",
  children,
  className,
  ...rest
}: ItemProps) {
  const list = useContext(ListContext)
  const calm = useReducedMotion()
  const [enter] = useState<"cascade" | "open" | "still">(() =>
    list?.first.current ? "cascade" : list && !list.still.current ? "open" : "still",
  )
  const Tag = motion[as] as typeof motion.li
  const shut = calm ? { opacity: 0 } : { opacity: 0, height: 0, overflow: "clip" }
  return (
    <Tag
      className={className}
      layout={order == null ? false : "position"}
      layoutDependency={order}
      transition={{ layout: calm ? { duration: 0 } : SPRING }}
      variants={{
        cascade: calm ? { opacity: 0 } : { opacity: 0, y: 10 },
        open: shut,
        still: {},
        shown: {
          opacity: 1,
          y: 0,
          height: "auto",
          transitionEnd: { overflow: "visible" },
          transition:
            enter === "cascade"
              ? { ...ENTER, delay: Math.min(index, STAGGER_LIMIT) * STAGGER }
              : calm
                ? FADE
                : { duration: 0.28, ease: EASE_OUT },
        },
        gone: (still: boolean) => ({
          ...shut,
          transition: still ? { duration: 0 } : calm ? FADE : { duration: 0.24, ease: EASE_OUT },
        }),
      }}
      initial={enter === "still" ? false : enter}
      animate="shown"
      exit="gone"
      {...rest}
    >
      {children}
    </Tag>
  )
}

/* ── Sliding highlight behind the picked option ──────────────────── */

type Slot = { x: number; y: number; width: number; height: number }

// Follows the `[data-on="true"]` child of `ref`, which must be positioned.
export function useSlot(ref: RefObject<HTMLElement | null>, active: string) {
  const [slot, setSlot] = useState<Slot | null>(null)
  // biome-ignore lint/correctness/useExhaustiveDependencies: `active` is what moves it.
  useLayoutEffect(() => {
    const box = ref.current
    if (!box) return
    const read = () => {
      const on = box.querySelector<HTMLElement>('[data-on="true"]')
      setSlot(
        on?.offsetWidth
          ? { x: on.offsetLeft, y: on.offsetTop, width: on.offsetWidth, height: on.offsetHeight }
          : null,
      )
    }
    read()
    const watch = new ResizeObserver(read)
    watch.observe(box)
    return () => watch.disconnect()
  }, [ref, active])
  return slot
}
export function Slider({ slot, className }: { slot: Slot | null; className?: string }) {
  const calm = useReducedMotion()
  if (!slot) return null
  return (
    <motion.span
      aria-hidden="true"
      className={`absolute top-0 left-0 ${className ?? ""}`}
      initial={false}
      animate={slot}
      transition={calm ? { duration: 0 } : SPRING}
    />
  )
}
