import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react"
import { type KeyboardEvent, useEffect, useRef, useState } from "react"

// One month to pick a day from. Press the month's name to jump to another month
// or year, for things that keep. Dates are "2027-01-17".
export type CalendarProps = {
  value: string | null
  onSelect: (date: string) => void
  // Marks today. Left out, it's the day it is.
  today?: string
}

const DAY = 86400000
const parse = (iso: string) => new Date(`${iso}T00:00:00Z`)
const iso = (d: Date) => d.toISOString().slice(0, 10)
const show = (d: Date, options: Intl.DateTimeFormatOptions) =>
  d.toLocaleDateString("en-US", { timeZone: "UTC", ...options })
export const todayIso = () => {
  const d = new Date()
  return iso(new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())))
}
const first = (date: string) => `${date.slice(0, 7)}-01`
const shiftMonth = (month: string, by: number) => {
  const d = parse(month)
  return iso(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + by, 1)))
}
const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
const MOVE: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }
const ARROW =
  "grid size-11 shrink-0 place-items-center rounded-full text-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-accent"
const TITLE =
  "-ml-3 inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-base font-extrabold tabular-nums text-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-accent"

export function Calendar({ value, onSelect, today = todayIso() }: CalendarProps) {
  const [month, setMonth] = useState(first(value ?? today))
  const [months, setMonths] = useState(false)
  // The day the arrow keys are on.
  const [at, setAt] = useState(value ?? today)
  const moved = useRef(false)
  const grid = useRef<HTMLDivElement>(null)
  // A date typed beside the calendar turns it to that month.
  useEffect(() => {
    if (!value) return
    setMonth(first(value))
    setAt(value)
  }, [value])
  useEffect(() => {
    if (moved.current) grid.current?.querySelector<HTMLElement>("[tabindex='0']")?.focus()
    moved.current = false
  })

  const start = parse(month)
  const year = start.getUTCFullYear()
  const lead = (start.getUTCDay() + 6) % 7
  const length = new Date(Date.UTC(year, start.getUTCMonth() + 1, 0)).getUTCDate()
  const days = Array.from({ length }, (_, i) => iso(new Date(start.getTime() + i * DAY)))
  const stop = days.includes(at) ? at : days[0]

  function onKeyDown(event: KeyboardEvent) {
    const page = event.key === "PageUp" ? -1 : event.key === "PageDown" ? 1 : 0
    const by = MOVE[event.key]
    if (!by && !page) return
    event.preventDefault()
    const next = page
      ? shiftMonth(month, page)
      : iso(new Date(parse(stop as string).getTime() + (by as number) * DAY))
    moved.current = true
    setAt(next)
    setMonth(first(next))
  }

  return (
    <div className="flex flex-col gap-2">
      {/* The month leads and its two arrows sit together, apart from the modal's own way back. */}
      <div className="flex items-center">
        <button
          type="button"
          aria-expanded={months}
          aria-live="polite"
          onClick={() => setMonths(!months)}
          className={TITLE}
        >
          {months ? year : show(start, { month: "long", year: "numeric" })}
          <ChevronDown
            aria-hidden="true"
            className={`size-4 transition-transform duration-200 ${months ? "rotate-180" : ""}`}
            strokeWidth={2.5}
          />
        </button>
        <button
          type="button"
          aria-label={months ? "Year before" : "Month before"}
          className={`ml-auto ${ARROW}`}
          onClick={() => setMonth(shiftMonth(month, months ? -12 : -1))}
        >
          <ChevronLeft aria-hidden="true" className="size-5" />
        </button>
        <button
          type="button"
          aria-label={months ? "Year after" : "Month after"}
          className={ARROW}
          onClick={() => setMonth(shiftMonth(month, months ? 12 : 1))}
        >
          <ChevronRight aria-hidden="true" className="size-5" />
        </button>
      </div>
      {/* Both are as tall as the longest month, so the arrows stay under the finger. */}
      {months ? (
        <div className="grid h-73 grid-cols-3 grid-rows-4 gap-2">
          {Array.from({ length: 12 }, (_, i) => iso(new Date(Date.UTC(year, i, 1)))).map((m) => (
            <button
              key={m}
              type="button"
              aria-label={show(parse(m), { month: "long", year: "numeric" })}
              aria-pressed={!!value && first(value) === m}
              onClick={() => {
                setMonth(m)
                setMonths(false)
              }}
              className={`rounded-full text-base font-semibold outline-none transition-colors focus-visible:ring-3 focus-visible:ring-accent ${
                value && first(value) === m
                  ? "bg-primary text-accent"
                  : first(today) === m
                    ? "bg-soft text-primary"
                    : "text-foreground hover:bg-muted"
              }`}
            >
              {show(parse(m), { month: "short" })}
            </button>
          ))}
        </div>
      ) : (
        // biome-ignore lint/a11y/noStaticElementInteractions: moves the focus between the days inside.
        <div
          ref={grid}
          onKeyDown={onKeyDown}
          className="grid h-73 grid-cols-7 grid-rows-[28px_repeat(6,44px)] justify-items-center"
        >
          {WEEK.map((d) => (
            <span key={d} className="text-xs leading-7 font-semibold text-muted-foreground">
              {d}
            </span>
          ))}
          {days.map((d, i) => {
            const picked = d === value
            return (
              <button
                key={d}
                type="button"
                tabIndex={d === stop ? 0 : -1}
                aria-label={show(parse(d), {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })}
                aria-pressed={picked}
                aria-current={d === today ? "date" : undefined}
                onClick={() => onSelect(d)}
                style={i ? undefined : { gridColumnStart: lead + 1 }}
                className={`size-11 rounded-full text-base tabular-nums outline-none transition-colors focus-visible:ring-3 focus-visible:ring-accent ${
                  picked
                    ? "bg-primary font-extrabold text-accent"
                    : d === today
                      ? "bg-soft font-extrabold text-primary"
                      : d < today
                        ? "text-muted-foreground hover:bg-muted"
                        : "font-medium text-foreground hover:bg-muted"
                }`}
              >
                {i + 1}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
