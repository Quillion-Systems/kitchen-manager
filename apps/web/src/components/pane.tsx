import { animate, motion, useReducedMotion } from "motion/react"
import {
  createContext,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import { createPortal } from "react-dom"
import { ENTER } from "./motion"

// Choices inside a modal. Rather than float a dropdown over it, the choice takes
// the modal's place as a step of its own, with a way back. What was filled in
// stays as it was underneath.
type Shown = { title: string; back: () => void }
type PaneState = { host: HTMLElement | null; show: (pane: Shown | null) => void }
const PaneContext = createContext<PaneState | null>(null)

// Whether there's a modal around to hold a step.
export const useInModal = () => useContext(PaneContext) !== null

// Sheet's side of it: `pane` is the step on show, `wrap` lays out the content.
export function usePaneHost() {
  const [pane, setPane] = useState<Shown | null>(null)
  const [host, setHost] = useState<HTMLElement | null>(null)
  const main = useRef<HTMLDivElement>(null)
  const scrolled = useRef<[Element, number][]>([])
  const calm = useReducedMotion()
  const value = useMemo<PaneState>(
    () => ({
      host,
      show(next) {
        // Hiding the form would lose how far down it was.
        if (next)
          scrolled.current = [...(main.current?.querySelectorAll("[data-scroll]") ?? [])].map(
            (el) => [el, el.scrollTop],
          )
        setPane(next)
      },
    }),
    [host],
  )
  const was = useRef(false)
  useLayoutEffect(() => {
    if (!pane && was.current && main.current) {
      for (const [el, top] of scrolled.current) el.scrollTop = top
      if (!calm) animate(main.current, { opacity: [0, 1], x: [-16, 0] }, ENTER)
    }
    was.current = !!pane
  }, [pane, calm])
  const wrap = (children: ReactNode) => (
    <PaneContext value={value}>
      <div ref={main} className={pane ? "hidden" : "flex min-h-0 flex-col gap-4"}>
        {children}
      </div>
      <div ref={setHost} className={pane ? "flex min-h-0 flex-col" : "hidden"} />
    </PaneContext>
  )
  return { pane, wrap }
}

export type ChoicePanelProps = {
  open: boolean
  title: string
  onClose: () => void
  // Gets focus back when it closes.
  trigger: RefObject<HTMLElement | null>
  children: ReactNode
}

// A step in a modal, or a dropdown under its field on a page.
export function ChoicePanel({ open, title, ...rest }: ChoicePanelProps) {
  const pane = useContext(PaneContext)
  if (!open) return null
  return pane ? <Step title={title} pane={pane} {...rest} /> : <Floating title={title} {...rest} />
}

function Step({
  title,
  onClose,
  trigger,
  pane,
  children,
}: Omit<ChoicePanelProps, "open"> & { pane: PaneState }) {
  const close = useRef(onClose)
  close.current = onClose
  const { host, show } = pane
  useLayoutEffect(() => {
    const field = trigger.current
    show({ title, back: () => close.current() })
    return () => {
      show(null)
      requestAnimationFrame(() => field?.focus({ preventScroll: true }))
    }
  }, [title, show, trigger])
  return host
    ? createPortal(
        <motion.div
          data-pane
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={ENTER}
          className="flex min-h-0 flex-col gap-4"
        >
          {children}
        </motion.div>,
        host,
      )
    : null
}

function Floating({ title, onClose, trigger, children }: Omit<ChoicePanelProps, "open">) {
  const ref = useRef<HTMLDivElement>(null)
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      const at = event.target as Node
      if (!ref.current?.contains(at) && !trigger.current?.contains(at)) close.current()
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      close.current()
      trigger.current?.focus()
    }
    document.addEventListener("mousedown", onPointerDown)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("mousedown", onPointerDown)
      document.removeEventListener("keydown", onKey)
    }
  }, [trigger])
  return (
    <div
      ref={ref}
      role="dialog"
      aria-label={title}
      className="absolute top-full left-0 z-10 mt-2 flex w-full min-w-80 flex-col gap-3 rounded-3xl border border-border bg-surface p-4 shadow-xl"
    >
      {children}
    </div>
  )
}

// The field that opens a choice. Looks like the text fields around it.
export const CHOICE_FIELD =
  "flex h-13 w-full items-center justify-between gap-3 rounded-2xl border-[1.5px] border-input bg-input-background px-4 text-left text-base text-foreground outline-none transition-colors hover:border-primary focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-accent"
