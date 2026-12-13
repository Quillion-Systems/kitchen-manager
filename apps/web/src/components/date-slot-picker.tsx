export type DateOption = {
  value: string
  dayOfWeek: string
  dayNumber: number | string
  disabled?: boolean
}

export type TimeSlotOption = {
  value: string
  label: string
  disabled?: boolean
}

export type DateSlotPickerProps = {
  dates: ReadonlyArray<DateOption>
  selectedDate: string
  onDateChange: (value: string) => void
  slots: ReadonlyArray<TimeSlotOption>
  selectedSlot: string
  onSlotChange: (value: string) => void
  className?: string
}

export function DateSlotPicker({
  dates,
  selectedDate,
  onDateChange,
  slots,
  selectedSlot,
  onSlotChange,
  className,
}: DateSlotPickerProps) {
  return (
    <div
      className={`flex w-full flex-col gap-4 rounded-3xl border border-border bg-surface p-4 sm:p-7 ${className ?? ""}`}
    >
      <div className="flex gap-2 overflow-x-auto pb-1">
        {dates.map((date) => {
          const active = date.value === selectedDate
          return (
            <button
              key={date.value}
              type="button"
              disabled={date.disabled}
              onClick={() => onDateChange(date.value)}
              aria-pressed={active}
              className={`flex h-[76px] w-16 shrink-0 flex-col items-center justify-center gap-0.5 rounded-[20px] border-[1.5px] transition-colors outline-none focus-visible:ring-3 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-50 ${
                active
                  ? "border-primary bg-primary text-accent"
                  : "border-input bg-transparent text-primary hover:bg-background"
              }`}
            >
              <span className="text-xs font-medium">{date.dayOfWeek}</span>
              <span className="text-lg font-extrabold tracking-tight tabular-nums">
                {date.dayNumber}
              </span>
            </button>
          )
        })}
      </div>

      <div className="grid grid-cols-2 gap-2 min-[420px]:grid-cols-3 sm:grid-cols-5">
        {slots.map((slot) => {
          const active = slot.value === selectedSlot && !slot.disabled
          return (
            <button
              key={slot.value}
              type="button"
              disabled={slot.disabled}
              onClick={() => onSlotChange(slot.value)}
              aria-pressed={active}
              className={`h-12 rounded-[14px] border-[1.5px] px-2 text-sm font-medium tabular-nums transition-colors outline-none focus-visible:ring-3 focus-visible:ring-accent ${
                slot.disabled
                  ? "cursor-not-allowed border-muted bg-muted text-muted-foreground line-through"
                  : active
                    ? "border-accent bg-accent font-bold text-accent-foreground"
                    : "border-input bg-input-background text-foreground hover:border-primary"
              }`}
            >
              {slot.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
