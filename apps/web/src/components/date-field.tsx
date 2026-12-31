import { CalendarDays } from "lucide-react"
import { type ReactNode, useId, useRef, useState } from "react"
import { Button } from "./button"
import { Calendar, todayIso } from "./calendar"
import { Field } from "./field"
import { CHOICE_FIELD, ChoicePanel } from "./pane"

// A date on its own, like a best before. Opens our own calendar everywhere, so it
// looks the same on every device. With a keyboard the date can be typed too.
export type DateFieldProps = {
  label: string
  // Names the calendar: "Best before".
  title?: string
  value: string | null
  onChange: (date: string | null) => void
  placeholder?: string
  hint?: ReactNode
  today?: string
  className?: string
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"]

// Reads "Jan 17 2027", "17 jan 27", "1/17/27" and "2027-01-17". "Jan 2027" is the
// last day of that month, as on a package. With no year it's the next one coming.
export function readDate(text: string, today: string): string | null {
  const parts = text.toLowerCase().match(/[a-z]+|\d+/g) ?? []
  const word = parts.find((p) => /[a-z]/.test(p) && !/^(st|nd|rd|th)$/.test(p))
  const month = word && word.length > 2 ? MONTHS.findIndex((m) => word.startsWith(m)) : -1
  const nums = parts.filter((p) => /\d/.test(p))
  if (word && month < 0) return null
  const build = (year: number | null, m: number, day: number | null): string | null => {
    const full = year == null ? Number(today.slice(0, 4)) : year < 100 ? 2000 + year : year
    if (full < 2000 || full > 2099 || m < 0 || m > 11) return null
    const last = new Date(Date.UTC(full, m + 1, 0)).getUTCDate()
    if (day != null && (day < 1 || day > last)) return null
    const date = new Date(Date.UTC(full, m, day ?? last)).toISOString().slice(0, 10)
    return year == null && date < today ? build(full + 1, m, day) : date
  }
  const [a, b, c] = nums.map(Number)
  if (month >= 0) {
    if (a == null) return null
    if (nums[0]?.length === 4) return build(a, month, b ?? null)
    if (b == null) return build(null, month, a)
    return build(b, month, a)
  }
  if (a == null || b == null) return null
  if (nums[0]?.length === 4) return build(a, b - 1, c ?? null)
  // Month first, unless that can't be one.
  return a > 12 ? build(c ?? null, b - 1, a) : build(c ?? null, a - 1, b)
}

export const formatDate = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    year: "numeric",
  })

export function DateField({
  label,
  title = label,
  value,
  onChange,
  placeholder = "Add a date",
  hint,
  today = todayIso(),
  className,
}: DateFieldProps) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [text, setText] = useState("")
  const trigger = useRef<HTMLButtonElement>(null)
  const typed = readDate(text, today)
  const close = () => {
    setOpen(false)
    setText("")
  }
  const pick = (date: string | null) => {
    onChange(date)
    close()
  }
  return (
    <div className={`relative flex flex-col gap-2 ${className ?? ""}`}>
      <span id={`${id}-label`} className="text-sm font-medium text-foreground">
        {label}
      </span>
      <button
        ref={trigger}
        id={id}
        type="button"
        aria-labelledby={`${id}-label ${id}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => (open ? close() : setOpen(true))}
        className={CHOICE_FIELD}
      >
        <span className={`min-w-0 truncate ${value ? "tabular-nums" : "text-muted-foreground"}`}>
          {value ? formatDate(value) : placeholder}
        </span>
        <CalendarDays aria-hidden="true" className="size-4.5 shrink-0 text-primary" />
      </button>
      {hint ? <p className="text-sm text-muted-foreground">{hint}</p> : null}
      <ChoicePanel open={open} title={title} onClose={close} trigger={trigger}>
        <div className="max-md:hidden">
          <Field
            label="Type it, or pick a day"
            placeholder="Jan 17 2027"
            autoComplete="off"
            value={text}
            error={text.trim().length > 7 && !typed ? "Try it like Jan 17 2027." : undefined}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return
              e.preventDefault()
              if (typed) pick(typed)
            }}
          />
        </div>
        <Calendar value={typed ?? value} today={today} onSelect={pick} />
        {typed ? (
          <Button onClick={() => pick(typed)}>Use {formatDate(typed)}</Button>
        ) : value ? (
          <Button variant="white" onClick={() => pick(null)}>
            Remove the date
          </Button>
        ) : null}
      </ChoicePanel>
    </div>
  )
}
