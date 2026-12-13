import { type PointerEvent, useRef, useState } from "react"

export type SwipeToCompleteProps = {
  label?: string
  completedLabel?: string
  undoLabel?: string
  completed?: boolean
  defaultCompleted?: boolean
  onComplete?: () => void
  onUndo?: () => void
  className?: string
}

export function SwipeToComplete({
  label = "Swipe to finish cooking →",
  completedLabel = "✓ Cooked & pantry updated",
  undoLabel = "Undo",
  completed: controlledCompleted,
  defaultCompleted = false,
  onComplete,
  onUndo,
  className,
}: SwipeToCompleteProps) {
  const [internalCompleted, setInternalCompleted] = useState(defaultCompleted)
  const completed = controlledCompleted ?? internalCompleted
  const [offsetX, setOffsetX] = useState(0)
  const trackRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<{ startX: number; maxTravel: number } | null>(null)

  function finish() {
    if (controlledCompleted === undefined) setInternalCompleted(true)
    setOffsetX(0)
    onComplete?.()
  }

  function reset() {
    if (controlledCompleted === undefined) setInternalCompleted(false)
    setOffsetX(0)
    onUndo?.()
  }

  function handlePointerDown(event: PointerEvent<HTMLButtonElement>) {
    const track = trackRef.current
    if (!track) return
    dragRef.current = {
      startX: event.clientX,
      maxTravel: Math.max(1, track.offsetWidth - 64),
    }
    event.currentTarget.setPointerCapture?.(event.pointerId)
  }

  function handlePointerMove(event: PointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current
    if (!drag) return
    const next = Math.max(0, Math.min(drag.maxTravel, event.clientX - drag.startX))
    setOffsetX(next)
  }

  function handlePointerUp() {
    const drag = dragRef.current
    if (!drag) return
    const reached = offsetX >= drag.maxTravel * 0.85
    dragRef.current = null
    if (reached) finish()
    else setOffsetX(0)
  }

  if (completed) {
    return (
      <div
        className={`flex h-16 w-full items-center justify-between gap-3 rounded-full bg-accent py-2 pr-2 pl-6 text-base font-bold text-accent-foreground ${className ?? ""}`}
      >
        <span className="truncate">{completedLabel}</span>
        <button
          type="button"
          onClick={reset}
          className="h-12 shrink-0 rounded-full bg-primary px-5 text-sm font-bold text-accent transition-colors hover:bg-forest-900 focus-visible:ring-3 focus-visible:ring-primary focus-visible:outline-none"
        >
          {undoLabel}
        </button>
      </div>
    )
  }

  const labelOpacity = Math.max(0, 1 - offsetX / 160)

  return (
    <div
      ref={trackRef}
      className={`relative flex h-16 w-full items-center justify-center overflow-hidden rounded-full bg-foreground select-none ${className ?? ""}`}
    >
      <span
        style={{ opacity: labelOpacity }}
        className="truncate pr-4 pl-16 text-sm font-semibold text-soft sm:text-base"
      >
        {label}
      </span>
      <button
        type="button"
        aria-label={label}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault()
            finish()
          }
        }}
        style={{ transform: `translateX(${offsetX}px)` }}
        className="absolute top-1 left-1 flex size-14 cursor-grab touch-none items-center justify-center rounded-full bg-accent text-2xl font-extrabold text-accent-foreground outline-none focus-visible:ring-3 focus-visible:ring-cream-50 active:cursor-grabbing"
      >
        ✱
      </button>
    </div>
  )
}
