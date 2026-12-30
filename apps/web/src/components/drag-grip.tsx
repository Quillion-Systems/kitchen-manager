import { GripVertical } from "lucide-react"

// Shows that a row can be dragged, and is where to drag it from (see
// drag-list.tsx). With the keyboard, the up and down arrows move it.
export type DragGripProps = {
  // What it moves, for screen readers.
  name: string
  onMove: (delta: -1 | 1) => void
  className?: string
}

export function DragGrip({ name, onMove, className }: DragGripProps) {
  return (
    <button
      type="button"
      data-grip
      aria-label={`Drag to move ${name}`}
      onKeyDown={(event) => {
        const delta = event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 : 0
        if (!delta) return
        event.preventDefault()
        const grip = event.currentTarget
        onMove(delta)
        // Its row has moved, which can take the focus away.
        requestAnimationFrame(() => grip.focus({ preventScroll: true }))
      }}
      className={`grid size-11 shrink-0 cursor-grab touch-none place-items-center rounded-full text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-accent md:w-7 ${className ?? ""}`}
    >
      <GripVertical aria-hidden="true" className="size-5" />
    </button>
  )
}
