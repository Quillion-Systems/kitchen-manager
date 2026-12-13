import { ChevronDown } from "lucide-react"
import { useState } from "react"
import { Button } from "./button"
import { Chip } from "./chip"

export type DateRangePreset = {
  label: string
  startDay: number
  endDay: number
}

export type DateRangePickerProps = {
  monthShortLabel?: string
  monthFullLabel?: string
  year?: number
  daysInMonth?: number
  startOffset?: number
  maxSelectableDay?: number
  defaultStartDay?: number
  defaultEndDay?: number
  presets?: ReadonlyArray<DateRangePreset>
  onApply?: (range: { startDay: number; endDay: number }) => void
  className?: string
}

const DEFAULT_PRESETS: ReadonlyArray<DateRangePreset> = [
  { label: "Today", startDay: 29, endDay: 29 },
  { label: "Last 7 days", startDay: 23, endDay: 29 },
  { label: "Last 30 days", startDay: 1, endDay: 29 },
]

const WEEKDAY_HEADS = [
  { id: "mon", label: "M" },
  { id: "tue", label: "T" },
  { id: "wed", label: "W" },
  { id: "thu", label: "T" },
  { id: "fri", label: "F" },
  { id: "sat", label: "S" },
  { id: "sun", label: "S" },
] as const

export function DateRangePicker({
  monthShortLabel = "Sep",
  monthFullLabel = "September",
  year = 2026,
  daysInMonth = 30,
  startOffset = 1,
  maxSelectableDay = 29,
  defaultStartDay = 21,
  defaultEndDay = 27,
  presets = DEFAULT_PRESETS,
  onApply,
  className,
}: DateRangePickerProps) {
  const [rangeStart, setRangeStart] = useState(defaultStartDay)
  const [rangeEnd, setRangeEnd] = useState<number | null>(defaultEndDay)
  const [activePreset, setActivePreset] = useState("Custom")

  const effectiveEnd = rangeEnd ?? rangeStart
  const dayCount = effectiveEnd - rangeStart + 1
  const rangeText = `${monthShortLabel} ${rangeStart} – ${
    rangeEnd !== null ? `${monthShortLabel} ${rangeEnd}` : "…"
  }, ${year}`

  function pickDay(day: number) {
    if (rangeEnd === null && day >= rangeStart) {
      setRangeEnd(day)
      setActivePreset("Custom")
    } else {
      setRangeStart(day)
      setRangeEnd(null)
      setActivePreset("Custom")
    }
  }

  function pickPreset(preset: DateRangePreset) {
    setRangeStart(preset.startDay)
    setRangeEnd(preset.endDay)
    setActivePreset(preset.label)
  }

  return (
    <div
      className={`flex w-full flex-col gap-4 rounded-3xl border border-border bg-surface p-4 sm:p-7 ${className ?? ""}`}
    >
      <div className="text-xs uppercase tracking-[0.06em] text-forest-700">Date range picker</div>

      <div className="flex h-[52px] items-center justify-between gap-2.5 rounded-2xl border-[1.5px] border-primary bg-input-background px-4 ring-3 ring-accent">
        <span className="truncate text-sm font-medium tabular-nums text-foreground">
          {rangeText}
        </span>
        <ChevronDown className="size-4 shrink-0 text-primary" />
      </div>

      <div className="flex flex-wrap gap-1.5">
        {presets.map((preset) => (
          <Chip
            key={preset.label}
            selected={activePreset === preset.label}
            onToggle={() => pickPreset(preset)}
            className="h-9 px-3 text-xs"
          >
            {preset.label}
          </Chip>
        ))}
        <Chip
          selected={activePreset === "Custom"}
          onToggle={() => setActivePreset("Custom")}
          className="h-9 px-3 text-xs"
        >
          Custom
        </Chip>
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="text-base font-bold text-foreground">
          {monthFullLabel} {year}
        </div>
        <div className="grid grid-cols-7 gap-y-1">
          {WEEKDAY_HEADS.map((head) => (
            <span
              key={head.id}
              className="py-1 text-center text-2xs font-medium tabular-nums text-forest-700"
            >
              {head.label}
            </span>
          ))}
          {Array.from({ length: startOffset }, (_, i) => i + 1).map((padNum) => (
            <span key={`pad-${padNum}`} aria-hidden="true" />
          ))}
          {Array.from({ length: daysInMonth }, (_, idx) => {
            const day = idx + 1
            const disabled = day > maxSelectableDay
            const inRange = day >= rangeStart && day <= effectiveEnd
            const isStart = day === rangeStart
            const isEnd = day === effectiveEnd
            const isSingle = isStart && isEnd

            const radiusClass = isSingle
              ? "rounded-xl"
              : isStart
                ? "rounded-l-xl rounded-r-none"
                : isEnd
                  ? "rounded-r-xl rounded-l-none"
                  : inRange
                    ? "rounded-none"
                    : "rounded-xl"

            const toneClass =
              isStart || isEnd
                ? "bg-primary font-bold text-accent"
                : inRange
                  ? "bg-soft font-medium text-foreground"
                  : disabled
                    ? "cursor-not-allowed text-input"
                    : "text-foreground hover:bg-background"

            return (
              <button
                key={day}
                type="button"
                disabled={disabled}
                onClick={() => pickDay(day)}
                className={`h-10 text-xs tabular-nums transition-colors outline-none focus-visible:ring-3 focus-visible:ring-accent ${radiusClass} ${toneClass}`}
              >
                {day}
              </button>
            )
          })}
        </div>
      </div>

      <div className="flex items-center justify-between gap-2.5">
        <span className="text-xs tabular-nums text-forest-700">
          {rangeEnd !== null
            ? `${dayCount} ${dayCount === 1 ? "day" : "days"} selected`
            : "Pick an end date"}
        </span>
        <Button
          variant="primary"
          size="sm"
          disabled={rangeEnd === null}
          onClick={() => onApply?.({ startDay: rangeStart, endDay: effectiveEnd })}
          className="h-10 px-5"
        >
          Apply
        </Button>
      </div>
    </div>
  )
}
