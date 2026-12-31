import { createContext, type ReactNode, useContext, useState } from "react"
import { createPortal } from "react-dom"

// Lets a page put its buttons in the bar above it (a drawer's top row, or the
// line with the back button on phones), so they don't squeeze its title.
// `bar` gets the place for them; without a bar around, they stay where they are.
const Slot = createContext<HTMLElement | null>(null)

export function ActionBar({
  bar,
  children,
}: {
  bar: (slot: ReactNode) => ReactNode
  children: ReactNode
}) {
  const [el, setEl] = useState<HTMLElement | null>(null)
  return (
    <Slot value={el}>
      {bar(<div ref={setEl} className="contents" />)}
      {children}
    </Slot>
  )
}

export function useActionSlot() {
  const el = useContext(Slot)
  return { inBar: !!el, place: (actions: ReactNode) => (el ? createPortal(actions, el) : actions) }
}
