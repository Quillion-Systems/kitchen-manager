import { ArrowLeft, X } from "lucide-react"
import { AnimatePresence, motion, useDragControls, useReducedMotion } from "motion/react"
import { type ReactNode, useEffect, useId, useRef } from "react"
import { IconButton } from "./icon-button"
import { EASE_OUT, EaseHeight, EXIT, FADE, ModalLayer, PANEL_ENTER, PANEL_EXIT } from "./motion"
import { usePaneHost } from "./pane"
import { usePhone } from "./swipe-row"

// A form, picker or list of actions over the page: a sheet from the bottom edge
// on phones, a centred dialog on larger screens. The sheet closes by swiping it
// down, pressing outside it, Escape or its X.
export type SheetProps = {
  open: boolean
  title: string
  // A quieter line under the title.
  description?: ReactNode
  // Sits left of the title, e.g. a picture.
  media?: ReactNode
  onClose: () => void
  children: ReactNode
}

export function Sheet({ open, ...rest }: SheetProps) {
  return (
    <AnimatePresence propagate>{open ? <Panel key="sheet" {...rest} /> : null}</AnimatePresence>
  )
}

// Far or fast enough down to mean "close".
const FAR = 110
const FAST = 500

function Panel({ title, description, media, onClose, children }: Omit<SheetProps, "open">) {
  const id = useId()
  const phone = usePhone()
  const box = useRef<HTMLDivElement>(null)
  const { pane, wrap } = usePaneHost()
  // Escape goes back a step before it closes.
  useFocusInside(box, pane ? pane.back : onClose)
  const body = (
    <>
      <div className="flex items-center justify-between gap-3">
        {pane ? (
          <button
            type="button"
            aria-label="Back"
            onClick={pane.back}
            className="-mr-2 -ml-2.5 grid size-11 shrink-0 place-items-center rounded-full outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-accent"
          >
            <ArrowLeft aria-hidden="true" className="size-5.5" />
          </button>
        ) : (
          media
        )}
        <div className="min-w-0 flex-1">
          <h2
            id={id}
            className="text-xl leading-tight font-extrabold tracking-tight break-words text-foreground"
          >
            {pane ? pane.title : title}
          </h2>
          {description && !pane ? (
            <p className="text-sm text-muted-foreground">{description}</p>
          ) : null}
        </div>
        {/* A step only goes back, so nothing filled in is lost to a stray press. */}
        {pane ? null : (
          <IconButton
            variant="soft"
            aria-label="Close"
            onClick={onClose}
            className="size-11! shrink-0"
          >
            <X />
          </IconButton>
        )}
      </div>
      <EaseHeight>{wrap(children)}</EaseHeight>
    </>
  )
  return (
    <ModalLayer
      onClose={onClose}
      className={phone ? "touch-none items-end justify-center" : "items-center justify-center p-6"}
    >
      <div ref={box} className="contents">
        {phone ? (
          <Bottom id={id} onClose={onClose}>
            {body}
          </Bottom>
        ) : (
          <Centre id={id}>{body}</Centre>
        )}
      </div>
    </ModalLayer>
  )
}

function Centre({ id, children }: { id: string; children: ReactNode }) {
  return (
    <motion.div
      {...PANEL_ENTER}
      exit={PANEL_EXIT}
      role="dialog"
      aria-modal="true"
      aria-labelledby={id}
      tabIndex={-1}
      className="relative flex max-h-[92dvh] w-full max-w-md flex-col gap-4 overflow-x-clip overflow-y-auto rounded-3xl bg-surface px-5 pt-5 pb-6 text-foreground shadow-xl outline-none"
    >
      {children}
    </motion.div>
  )
}

function Bottom({
  id,
  onClose,
  children,
}: {
  id: string
  onClose: () => void
  children: ReactNode
}) {
  const controls = useDragControls()
  const calm = useReducedMotion()
  const dragged = useRef(false)
  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-labelledby={id}
      tabIndex={-1}
      initial={calm ? { opacity: 0 } : { y: "100%" }}
      animate={calm ? { opacity: 1 } : { y: 0 }}
      exit={calm ? { opacity: 0, transition: FADE } : { y: "100%", transition: EXIT }}
      transition={calm ? FADE : { duration: 0.3, ease: EASE_OUT }}
      drag="y"
      dragControls={controls}
      dragListener={false}
      dragMomentum={false}
      dragConstraints={{ top: 0, bottom: 0 }}
      dragElastic={{ top: 0, bottom: 1 }}
      dragTransition={{ bounceStiffness: 400, bounceDamping: 28 }}
      onPointerDown={(event) => {
        dragged.current = false
        // Fields and lists that scroll keep their own gestures.
        if (!(event.target as Element).closest("input, textarea, select, [data-scroll]"))
          controls.start(event)
      }}
      onDragStart={() => {
        dragged.current = true
      }}
      onDragEnd={(_, info) => {
        if (info.offset.y > FAR || info.velocity.y > FAST) onClose()
      }}
      onClickCapture={(event) => {
        // Letting go of a swipe on a button isn't a press of it.
        if (!dragged.current) return
        event.preventDefault()
        event.stopPropagation()
        dragged.current = false
      }}
      className="relative flex max-h-[min(92dvh,var(--room,92dvh))] w-full max-w-md flex-col gap-4 rounded-t-3xl bg-surface px-5 pt-3 pb-6 text-foreground shadow-xl outline-none select-none after:absolute after:inset-x-0 after:top-full after:h-20 after:bg-surface"
    >
      <span
        aria-hidden="true"
        data-handle
        className="mx-auto h-1.5 w-10 shrink-0 cursor-grab rounded-full bg-input active:cursor-grabbing"
      />
      {children}
    </motion.div>
  )
}

// Moves focus in, keeps Tab inside, closes on Escape and gives focus back.
export function useFocusInside(
  ref: { current: HTMLElement | null },
  onClose: () => void,
  trap = true,
) {
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    const panel = ref.current?.querySelector<HTMLElement>("[role=dialog]") ?? ref.current
    if (!panel?.contains(document.activeElement)) panel?.focus({ preventScroll: true })
    function onKey(event: KeyboardEvent) {
      if (event.defaultPrevented) return
      // The dialog on top gets the key.
      const top = [...document.querySelectorAll("[role=dialog][aria-modal=true]")].at(-1)
      if (top && top !== panel) return
      // An open menu inside takes Escape first.
      if (event.key === "Escape" && panel?.querySelector("[role=menu]")) return
      if (event.key === "Escape") close.current()
      if (event.key !== "Tab" || !trap || !panel) return
      const all = [
        ...panel.querySelectorAll<HTMLElement>("button, a[href], input, select, textarea"),
      ].filter((el) => el.offsetParent && el.tabIndex >= 0 && !(el as HTMLButtonElement).disabled)
      const edge = event.shiftKey ? all[0] : all.at(-1)
      if (document.activeElement === edge || document.activeElement === panel) {
        event.preventDefault()
        ;(event.shiftKey ? all.at(-1) : all[0])?.focus()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => {
      window.removeEventListener("keydown", onKey)
      if (before?.isConnected) before.focus({ preventScroll: true })
    }
  }, [ref, trap])
}

export type SheetAction = {
  label: string
  icon?: ReactNode
  tone?: "default" | "destructive"
  disabled?: boolean
  onSelect: () => void
}
// The rows of an actions sheet, big enough for a thumb.
export function SheetActions({ actions }: { actions: ReadonlyArray<SheetAction> }) {
  return (
    <ul className="-mx-2 flex flex-col">
      {actions.map((a) => (
        <li key={a.label}>
          <button
            type="button"
            disabled={a.disabled}
            onClick={a.onSelect}
            className={`flex min-h-13 w-full items-center gap-3.5 rounded-2xl px-3 text-left text-base font-semibold outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-accent focus-visible:ring-inset disabled:opacity-50 [&_svg]:size-5 [&_svg]:shrink-0 ${a.tone === "destructive" ? "text-destructive" : "text-foreground [&_svg]:text-forest-700"}`}
          >
            {a.icon}
            {a.label}
          </button>
        </li>
      ))}
    </ul>
  )
}
