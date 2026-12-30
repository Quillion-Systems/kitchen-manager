import { AnimatePresence, motion, useIsPresent } from "motion/react"
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { ENTER, FADE } from "./motion"

// Matches under a field while someone types. Floats over the form, so nothing
// moves: it hangs past the modal's edge when it needs to, and stays above the
// phone's keyboard.
export type SuggestionsProps = {
  // The id of the text field it belongs to.
  field: string
  label: string
  open: boolean
  // Leaving the field, or Escape.
  onClose: (why: "leave" | "escape") => void
  children: ReactNode
}

export function Suggestions({ field, open, ...rest }: SuggestionsProps) {
  const [layer, setLayer] = useState<HTMLElement | null>(null)
  useLayoutEffect(
    () =>
      setLayer(
        document.getElementById(field)?.closest<HTMLElement>("[data-modal]") ?? document.body,
      ),
    [field],
  )
  return layer
    ? createPortal(
        <AnimatePresence>
          {open ? <List key="list" field={field} {...rest} /> : null}
        </AnimatePresence>,
        layer,
      )
    : null
}

function List({ field, label, onClose, children }: Omit<SuggestionsProps, "open">) {
  const box = useRef<HTMLDivElement>(null)
  // Nothing more to close once it's on its way out.
  const present = useIsPresent()
  const close = useRef(onClose)
  close.current = present ? onClose : () => {}
  // Follows the field, which moves as its modal arrives or the keyboard opens.
  useLayoutEffect(() => {
    let frame = 0
    const place = () => {
      const at = document.getElementById(field)?.getBoundingClientRect()
      const el = box.current
      if (at && el) {
        const from = el.offsetParent?.getBoundingClientRect()
        const view = window.visualViewport
        const bottom = view ? view.offsetTop + view.height : window.innerHeight
        el.style.left = `${at.left - (from?.left ?? 0)}px`
        el.style.top = `${at.bottom + 8 - (from?.top ?? 0)}px`
        el.style.width = `${at.width}px`
        el.style.maxHeight = `${Math.max(120, bottom - at.bottom - 20)}px`
      }
      frame = requestAnimationFrame(place)
    }
    place()
    return () => cancelAnimationFrame(frame)
  }, [field])
  useEffect(() => {
    const input = document.getElementById(field)
    const leave = (event: Event) => {
      const to = event.target as Node
      if (to !== input && !box.current?.contains(to)) close.current("leave")
    }
    const key = (event: KeyboardEvent) => {
      const rows = [...(box.current?.querySelectorAll<HTMLElement>("[role=option]") ?? [])]
      const at = rows.indexOf(event.target as HTMLElement)
      if (event.target !== input && at < 0) return
      if (event.key === "Escape") close.current("escape")
      else if (event.key === "ArrowDown") (rows[at + 1] ?? rows[at])?.focus()
      else if (event.key === "ArrowUp") (rows[at - 1] ?? input)?.focus()
      else return
      // Escape closes the list and leaves the modal open.
      event.preventDefault()
      if (event.key === "Escape") input?.focus()
    }
    document.addEventListener("pointerdown", leave)
    document.addEventListener("focusin", leave)
    document.addEventListener("keydown", key)
    return () => {
      document.removeEventListener("pointerdown", leave)
      document.removeEventListener("focusin", leave)
      document.removeEventListener("keydown", key)
    }
  }, [field])
  return (
    <motion.div
      ref={box}
      role="listbox"
      aria-label={label}
      data-scroll
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, transition: FADE }}
      transition={ENTER}
      className="absolute z-60 flex touch-pan-y flex-col gap-0.5 overflow-y-auto overscroll-contain rounded-3xl border border-border bg-input-background p-1.5 shadow-[0_20px_40px_-20px_rgba(19,36,26,0.45)]"
    >
      <p
        aria-hidden="true"
        className="px-2.5 pt-2 pb-1 text-xs font-semibold text-muted-foreground"
      >
        {label}
      </p>
      {children}
    </motion.div>
  )
}

export type SuggestionProps = {
  media: ReactNode
  children: ReactNode
  detail?: ReactNode
  onSelect: () => void
}
export function Suggestion({ media, children, detail, onSelect }: SuggestionProps) {
  return (
    <button
      type="button"
      role="option"
      aria-selected={false}
      tabIndex={-1}
      onClick={onSelect}
      className="flex min-h-13 w-full shrink-0 items-center gap-3 rounded-[18px] px-2.5 py-1 text-left outline-none transition-colors hover:bg-cream-100 focus-visible:bg-cream-100"
    >
      {media}
      <span className="flex min-w-0 flex-1 flex-col">{children}</span>
      {detail ? (
        <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{detail}</span>
      ) : null}
    </button>
  )
}
