import { createContext, type ReactNode, useContext, useLayoutEffect, useState } from "react"

// RN mirror of apps/web/src/components/action-slot.tsx — lets a page put its
// buttons in the bar above it (a drawer's top row, or the line with the back
// button on phones), so they don't squeeze its title. `bar` gets the place for
// them.
const Slot = createContext<((actions: ReactNode) => void) | null>(null)

export function ActionBar({
  bar,
  children,
}: {
  bar: (slot: ReactNode) => ReactNode
  children: ReactNode
}) {
  const [actions, setActions] = useState<ReactNode>(null)
  return (
    <Slot value={setActions}>
      {bar(actions)}
      {children}
    </Slot>
  )
}

export const useInBar = () => useContext(Slot) !== null

// Its children go in the bar when there is one, and stay where they are if not.
export function InBar({ children }: { children: ReactNode }) {
  const place = useContext(Slot)
  // The bar draws them, so every change goes there.
  useLayoutEffect(() => place?.(children))
  useLayoutEffect(() => () => place?.(null), [place])
  return place ? null : children
}
