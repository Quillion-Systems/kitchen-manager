import { X } from "lucide-react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { type ReactNode, useEffect, useRef } from "react"
import { ActionBar } from "./action-slot"
import { IconButton } from "./icon-button"
import { EASE_OUT, EXIT, FADE } from "./motion"
import { useFocusInside } from "./sheet"

// Details beside a list, from the right edge of a wide screen. The page behind
// stays visible and usable: pressing another row (inside `data-drawer-list`)
// swaps what's shown, and pressing anywhere else outside closes it.
export type DrawerProps = {
  open: boolean
  label: string
  onClose: () => void
  children: ReactNode
}

export function Drawer({ open, ...rest }: DrawerProps) {
  return <AnimatePresence>{open ? <Panel key="drawer" {...rest} /> : null}</AnimatePresence>
}

function Panel({ label, onClose, children }: Omit<DrawerProps, "open">) {
  const ref = useRef<HTMLDivElement>(null)
  const calm = useReducedMotion()
  useFocusInside(ref, onClose, false)
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    function onPress(event: MouseEvent) {
      const el = event.target as Element
      if (!el.isConnected || ref.current?.contains(el)) return
      // Things opened from the drawer sit above it, and rows switch it.
      if (el.closest("[data-drawer-list] li, [data-modal], [data-layer]")) return
      close.current()
    }
    document.addEventListener("click", onPress)
    return () => document.removeEventListener("click", onPress)
  }, [])
  return (
    <motion.div
      ref={ref}
      role="dialog"
      aria-label={label}
      tabIndex={-1}
      initial={calm ? { opacity: 0 } : { x: "100%" }}
      animate={calm ? { opacity: 1 } : { x: 0 }}
      exit={
        calm
          ? { opacity: 0, transition: FADE }
          : { x: "100%", transition: { ...EXIT, duration: 0.18 } }
      }
      transition={calm ? FADE : { duration: 0.3, ease: EASE_OUT }}
      className="fixed inset-y-0 right-0 z-30 flex w-[min(400px,100vw)] xl:w-[520px] flex-col border-l border-border bg-surface text-foreground shadow-[-24px_0_48px_-32px_rgba(19,36,26,0.5)] outline-none"
    >
      <ActionBar
        bar={(slot) => (
          <div className="flex shrink-0 items-center justify-end gap-2 px-6 pt-5">
            {slot}
            <IconButton variant="soft" aria-label="Close" onClick={onClose} className="size-11!">
              <X />
            </IconButton>
          </div>
        )}
      >
        <div className="min-h-0 flex-1 overflow-y-auto px-6 pt-5 pb-8">{children}</div>
      </ActionBar>
    </motion.div>
  )
}
