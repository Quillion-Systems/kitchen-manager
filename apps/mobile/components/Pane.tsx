import { createContext, type ReactNode, useContext, useLayoutEffect, useRef } from "react"
import { Sheet } from "./Sheet"

// RN mirror of apps/web/src/components/pane.tsx — choices inside a sheet. Rather
// than open a second sheet over it, the choice takes the sheet's place as a step
// of its own, with a way back. What was filled in stays as it was underneath.

export type PaneStep = { title: string; back: () => void; content: ReactNode }

// How a field inside a sheet shows its step. Null outside of one.
export const PaneContext = createContext<((step: PaneStep | null) => void) | null>(null)

// Whether there's a sheet around to hold a step.
export const useInSheet = () => useContext(PaneContext) !== null

export type ChoicePanelProps = {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
}

// A step in a sheet, or a sheet of its own on a page.
export function ChoicePanel({ open, title, onClose, children }: ChoicePanelProps) {
  const show = useContext(PaneContext)
  if (!show) {
    return (
      <Sheet open={open} title={title} onClose={onClose}>
        {children}
      </Sheet>
    )
  }
  return open ? (
    <Step show={show} title={title} onClose={onClose}>
      {children}
    </Step>
  ) : null
}

function Step({
  show,
  title,
  onClose,
  children,
}: Omit<ChoicePanelProps, "open"> & { show: (step: PaneStep | null) => void }) {
  const close = useRef(onClose)
  close.current = onClose
  // The sheet draws it, so every change goes there.
  useLayoutEffect(() => show({ title, back: () => close.current(), content: children }))
  useLayoutEffect(() => () => show(null), [show])
  return null
}
