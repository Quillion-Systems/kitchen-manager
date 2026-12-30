import { AnimatePresence, motion } from "motion/react"
import { useEffect, useState } from "react"
import { createPortal } from "react-dom"
import { ENTER, FADE } from "./motion"

// Names icon-only buttons on hover and keyboard focus. Render it once, near the
// root: it finds every button that has an `aria-label` and no words of its own,
// so none can be missed. Only where there's a mouse and room (not on phones).
// Screen readers already get the label, so the bubble itself is hidden from them.

const DELAY = 350
const GAP = 8
type Tip = { text: string; x: number; y: number; below: boolean; key: number }

function target(event: Event): HTMLElement | null {
  const el = (event.target as Element | null)?.closest?.<HTMLElement>(
    "button[aria-label], a[aria-label]",
  )
  if (!el || el.dataset.noTip !== undefined) return null
  // Has words already.
  // biome-ignore lint/performance/useDomNodeTextContent: words hidden with CSS don't count.
  return /[\p{L}\p{N}]/u.test(el.innerText) ? null : el
}

export function Tooltips() {
  const [tip, setTip] = useState<Tip | null>(null)
  useEffect(() => {
    const desktop = matchMedia("(hover: hover) and (min-width: 768px)")
    let on: HTMLElement | null = null
    let timer = 0
    let key = 0
    function show(el: HTMLElement) {
      const r = el.getBoundingClientRect()
      const below = r.top < 48
      setTip({
        text: el.getAttribute("aria-label") ?? "",
        x: r.left + r.width / 2,
        y: below ? r.bottom + GAP : r.top - GAP,
        below,
        key: ++key,
      })
    }
    function hide() {
      clearTimeout(timer)
      on = null
      setTip(null)
    }
    function over(event: Event) {
      const el = desktop.matches ? target(event) : null
      if (el === on) return
      hide()
      if (!el) return
      on = el
      timer = window.setTimeout(() => el.isConnected && show(el), DELAY)
    }
    function focus(event: Event) {
      const el = desktop.matches ? target(event) : null
      if (!el?.matches(":focus-visible")) return
      hide()
      on = el
      show(el)
    }
    const key_ = (event: KeyboardEvent) => event.key === "Escape" && hide()
    document.addEventListener("pointerover", over)
    document.addEventListener("focusin", focus)
    document.addEventListener("focusout", hide)
    document.addEventListener("pointerdown", hide)
    document.addEventListener("keydown", key_)
    addEventListener("scroll", hide, true)
    return () => {
      hide()
      document.removeEventListener("pointerover", over)
      document.removeEventListener("focusin", focus)
      document.removeEventListener("focusout", hide)
      document.removeEventListener("pointerdown", hide)
      document.removeEventListener("keydown", key_)
      removeEventListener("scroll", hide, true)
    }
  }, [])
  return createPortal(
    <AnimatePresence>
      {tip ? (
        <motion.div
          key={tip.key}
          aria-hidden="true"
          data-tooltip
          className="pointer-events-none fixed z-80 max-w-60"
          style={{ top: tip.y, left: tip.x }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: FADE }}
          transition={ENTER}
        >
          {/* Slides back in when it would run off the side. */}
          <span
            ref={(el) => {
              if (!el) return
              const half = el.offsetWidth / 2
              const shift =
                Math.max(8 + half - tip.x, 0) || Math.min(innerWidth - 8 - half - tip.x, 0)
              el.style.transform = `translate(calc(-50% + ${shift}px), ${tip.below ? "0" : "-100%"})`
            }}
            className="block w-max max-w-60 rounded-lg bg-foreground px-2.5 py-1.5 text-xs font-semibold text-background shadow-lg"
          >
            {tip.text}
          </span>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  )
}
