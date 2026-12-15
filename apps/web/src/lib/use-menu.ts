import { type RefObject, useCallback, useEffect, useState } from "react"

// Open/closed state for a popover-style menu. Escape always closes it; when
// containerRefs is given, a mousedown outside every container closes it too.
// containerRefs must be referentially stable (e.g. wrapped in useMemo).
export function useMenu({
  defaultOpen = false,
  containerRefs,
}: {
  defaultOpen?: boolean
  containerRefs?: ReadonlyArray<RefObject<HTMLElement | null>>
} = {}) {
  const [open, setOpen] = useState(defaultOpen)
  const close = useCallback(() => setOpen(false), [])
  const toggle = useCallback(() => setOpen((prev) => !prev), [])

  useEffect(() => {
    if (!open) return
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false)
    }
    function handlePointerDown(event: MouseEvent) {
      if (!containerRefs) return
      const target = event.target as Node
      if (!containerRefs.some((ref) => ref.current?.contains(target))) setOpen(false)
    }
    window.addEventListener("keydown", handleKey)
    window.addEventListener("mousedown", handlePointerDown)
    return () => {
      window.removeEventListener("keydown", handleKey)
      window.removeEventListener("mousedown", handlePointerDown)
    }
  }, [open, containerRefs])

  return { open, setOpen, close, toggle }
}
