import { Minus, Plus } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { IconButton } from "./icon-button"
import { RollingNumber } from "./rolling-number"

// How much of something. Press the number to type it, or nudge it with the
// buttons; holding one keeps going. This is the one place numbers roll as they
// change, and it's for editing in a modal. Numbers elsewhere just change.
export type QuantityFieldProps = {
  value: number
  onChange: (value: number) => void
  label: string
  // The value as shown at rest: "1½ bags", "1.2 kg".
  format: (value: number) => string
  // The unit beside the number while typing: "bags", "g".
  unit: (value: number) => string
  // The buttons land on multiples of this.
  step?: number
  // Smaller steps for 1 and under, so half a jar is one press away.
  fine?: number
  // Zero is only allowed when this is 0.
  min?: number
  max?: number
  className?: string
}

const PARTS: Record<string, number> = { "¼": 0.25, "½": 0.5, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3 }
const tidy = (n: number) => Math.round(n * 100) / 100

// Reads "12", "1.5", "1,5", "1/2", "1 1/2" and "1½". Null when it isn't a number.
export function readQuantity(text: string): number | null {
  const m = text
    .trim()
    .replace(",", ".")
    .match(/^(\d*\.?\d*)\s*(?:([¼½¾⅓⅔])|(\d+)\/(\d+))?$/)
  const over = text.trim().match(/^(\d+)\/(\d+)$/)
  if (over) return Number(over[2]) ? tidy(Number(over[1]) / Number(over[2])) : null
  if (!m || !/[\d¼½¾⅓⅔]/.test(text)) return null
  const part = m[2] ? (PARTS[m[2]] ?? 0) : m[3] ? Number(m[3]) / Number(m[4]) : 0
  const n = Number(m[1] || 0) + part
  return Number.isFinite(n) ? tidy(n) : null
}

export function QuantityField({
  value,
  onChange,
  label,
  format,
  unit,
  step = 1,
  fine = step,
  min = 0.01,
  max = 99999,
  className,
}: QuantityFieldProps) {
  // What's being typed; null at rest.
  const [draft, setDraft] = useState<string | null>(null)
  const [over, setOver] = useState(false)
  const fresh = useRef(false)
  const typing = draft !== null

  const up = (n: number) =>
    Math.min(max, tidy(n < 1 ? n + fine : (Math.floor(n / step + 1e-6) + 1) * step))
  const down = (n: number) =>
    tidy(n <= 1 ? n - fine : Math.max(fine < step ? 1 : 0, (Math.ceil(n / step - 1e-6) - 1) * step))

  function type(text: string) {
    const clean = text.replace(/[^\d.,/ ¼½¾⅓⅔]/g, "").slice(0, 8)
    setDraft(clean)
    const n = readQuantity(clean)
    setOver(n !== null && n > max)
    if (n !== null && n >= min) onChange(Math.min(n, max))
  }
  const nudge = (next: (n: number) => number) => (n: number) => {
    setOver(false)
    onChange(next(n))
  }

  return (
    <div className={`flex flex-col gap-2 ${className ?? ""}`}>
      <div className="flex items-center gap-2">
        <Nudge label="Less" value={value} disabled={down(value) < min} onNudge={nudge(down)}>
          <Minus strokeWidth={2.5} />
        </Nudge>
        <label className="relative flex h-13 min-w-0 flex-1 cursor-text items-center justify-center gap-1.5 rounded-2xl border-[1.5px] border-input bg-input-background px-3 text-xl font-extrabold tabular-nums transition-colors focus-within:border-primary focus-within:ring-3 focus-within:ring-accent hover:border-primary">
          <input
            aria-label={`${label}, in ${unit(2)}`}
            inputMode="decimal"
            enterKeyHint="done"
            autoComplete="off"
            value={draft ?? String(value)}
            onFocus={(e) => {
              setDraft(String(value))
              e.currentTarget.select()
              fresh.current = true
            }}
            // The press that focused it drops the selection, so typing would add to the number.
            onClick={(e) => {
              if (fresh.current) e.currentTarget.select()
              fresh.current = false
            }}
            onChange={(e) => {
              fresh.current = false
              type(e.target.value)
            }}
            onBlur={() => setDraft(null)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault()
                e.currentTarget.blur()
              } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                e.preventDefault()
                const next = e.key === "ArrowUp" ? up(value) : down(value)
                if (next < min) return
                setOver(false)
                onChange(next)
                setDraft(String(next))
              }
            }}
            style={{ width: `${Math.max(1, (draft ?? String(value)).length) + 0.5}ch` }}
            className={`min-w-0 bg-transparent text-right outline-none ${typing ? "" : "opacity-0"}`}
          />
          <span
            aria-hidden="true"
            className={`truncate text-base font-semibold text-muted-foreground ${typing ? "" : "opacity-0"}`}
          >
            {unit(value)}
          </span>
          <output
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 flex items-center justify-center px-3 ${typing ? "invisible" : ""}`}
          >
            <RollingNumber>{format(value)}</RollingNumber>
          </output>
        </label>
        <Nudge label="More" value={value} disabled={value >= max} onNudge={nudge(up)}>
          <Plus strokeWidth={2.5} />
        </Nudge>
      </div>
      {over && value === max ? (
        <p role="status" className="text-center text-sm text-muted-foreground">
          You only have {format(max)}.
        </p>
      ) : null}
    </div>
  )
}

// One press, one step. Held down, it repeats and speeds up.
function Nudge({
  label,
  value,
  disabled,
  onNudge,
  children,
}: {
  label: string
  value: number
  disabled: boolean
  onNudge: (n: number) => void
  children: React.ReactNode
}) {
  const live = useRef({ value, disabled, onNudge })
  live.current = { value, disabled, onNudge }
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const held = useRef(false)
  const stop = () => clearTimeout(timer.current)
  useEffect(() => () => clearTimeout(timer.current), [])
  function repeat(wait: number) {
    timer.current = setTimeout(() => {
      if (live.current.disabled) return
      held.current = true
      live.current.onNudge(live.current.value)
      repeat(Math.max(35, wait > 200 ? 140 : wait * 0.9))
    }, wait)
  }
  return (
    <IconButton
      variant="white"
      aria-label={label}
      disabled={disabled}
      onPointerDown={(e) => {
        held.current = false
        if (e.button === 0) repeat(400)
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      onClick={() => {
        if (!held.current) onNudge(value)
        held.current = false
      }}
      className="shrink-0 touch-manipulation select-none"
    >
      {children}
    </IconButton>
  )
}
