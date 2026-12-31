import { AnimatePresence, motion } from "motion/react"
import { isValidElement, type ReactNode } from "react"
import { ENTER, EXIT } from "./motion"

// Where a page's Toast floats: over everything, above the phone's tab bar. A
// toast rises in and fades away. Give each message its own `key`, so a new one
// comes in fresh and its countdown starts again.
export function ToastArea({ children }: { children?: ReactNode }) {
  return (
    <div className="pointer-events-none fixed inset-x-3 bottom-24 z-60 flex justify-center md:bottom-8">
      <AnimatePresence mode="popLayout">
        {children ? (
          <motion.div
            key={(isValidElement(children) && children.key) || "toast"}
            className="pointer-events-auto max-w-full"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, transition: EXIT }}
            transition={ENTER}
          >
            {children}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  )
}
