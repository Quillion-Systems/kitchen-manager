import { Minus, Plus } from "lucide-react"
import { IconButton } from "./icon-button"

// A minus / plus button pair for nudging a whole number. It does not show the
// value itself: pair it with a label that does (FactTile's `action` slot, a
// form row). Both buttons need accessible labels since they're icon-only.
export type StepperProps = {
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  step?: number
  decrementLabel: string
  incrementLabel: string
  className?: string
}

export function Stepper({
  value,
  onChange,
  min = 1,
  max = 99,
  step = 1,
  decrementLabel,
  incrementLabel,
  className,
}: StepperProps) {
  return (
    <div className={`flex items-center gap-1 ${className ?? ""}`}>
      <IconButton
        variant="white"
        size="sm"
        aria-label={decrementLabel}
        disabled={value <= min}
        onClick={() => onChange(Math.max(min, value - step))}
      >
        <Minus strokeWidth={2.5} />
      </IconButton>
      <IconButton
        variant="white"
        size="sm"
        aria-label={incrementLabel}
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + step))}
      >
        <Plus strokeWidth={2.5} />
      </IconButton>
    </div>
  )
}
