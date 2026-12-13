import { ChevronLeft, ChevronRight } from "lucide-react"
import { useState } from "react"
import { Badge } from "./badge"
import { IconButton } from "./icon-button"

export type PlannedMealEntry = {
  id: string
  slot: "Breakfast" | "Lunch" | "Dinner" | "Snack" | "Prep"
  recipeTitle: string
  prepDuration: string
  pantryReady?: boolean
}

export type MealPlanDayData = {
  day: number
  weekdayLabel: string
  meals: ReadonlyArray<PlannedMealEntry>
}

export type MealPlanCalendarProps = {
  monthLabel: string
  yearLabel: string
  // Number of leading blank cells before day 1 (Monday = 0).
  startOffset?: number
  days: ReadonlyArray<MealPlanDayData>
  defaultSelectedDay?: number
  onPrevMonth?: () => void
  onNextMonth?: () => void
  className?: string
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const

export function MealPlanCalendar({
  monthLabel,
  yearLabel,
  startOffset = 3,
  days,
  defaultSelectedDay = 3,
  onPrevMonth,
  onNextMonth,
  className,
}: MealPlanCalendarProps) {
  const [selectedDay, setSelectedDay] = useState(defaultSelectedDay)
  const activeDayData = days.find((d) => d.day === selectedDay) ?? days[0]

  return (
    <div
      className={`flex w-full flex-col gap-4 rounded-3xl border border-border bg-surface p-4 sm:p-7 ${className ?? ""}`}
    >
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
          {monthLabel}{" "}
          <span className="text-md font-medium tabular-nums text-forest-700">{yearLabel}</span>
        </h3>
        <div className="flex items-center gap-1.5">
          <IconButton
            variant="white"
            size="sm"
            aria-label="Previous month"
            onClick={onPrevMonth}
            className="size-10 border-input sm:size-11"
          >
            <ChevronLeft />
          </IconButton>
          <IconButton
            variant="white"
            size="sm"
            aria-label="Next month"
            onClick={onNextMonth}
            className="size-10 border-input sm:size-11"
          >
            <ChevronRight />
          </IconButton>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
        {WEEKDAYS.map((day) => (
          <span
            key={day}
            className="pb-1 text-center text-2xs font-medium tabular-nums text-forest-700"
          >
            {day}
          </span>
        ))}
        {Array.from({ length: startOffset }, (_, i) => i + 1).map((padNum) => (
          <span key={`blank-${padNum}`} aria-hidden="true" />
        ))}
        {days.map((entry) => {
          const active = entry.day === selectedDay
          const empty = entry.meals.length === 0
          return (
            <button
              key={entry.day}
              type="button"
              onClick={() => setSelectedDay(entry.day)}
              aria-pressed={active}
              className={`flex min-h-[52px] flex-col items-start justify-between rounded-[14px] border-[1.5px] p-1.5 text-left transition-colors outline-none focus-visible:ring-3 focus-visible:ring-accent sm:min-h-16 sm:p-2 ${
                active
                  ? "border-primary bg-primary text-accent"
                  : empty
                    ? "border-border bg-background text-forest-400 hover:border-input"
                    : "border-border bg-input-background text-foreground hover:border-primary"
              }`}
            >
              <span className="text-xs font-bold tabular-nums sm:text-sm">{entry.day}</span>
              <span className="flex flex-wrap gap-0.5 sm:gap-1">
                {entry.meals.slice(0, 4).map((meal) => (
                  <span
                    key={meal.id}
                    aria-hidden="true"
                    className={`size-1.5 rounded-full ${active ? "bg-accent" : "bg-forest-400"}`}
                  />
                ))}
              </span>
            </button>
          )
        })}
      </div>

      {activeDayData ? (
        <div className="flex flex-col gap-1.5 rounded-[20px] border border-border bg-input-background px-4 py-3.5">
          <div className="text-base font-bold text-foreground">
            {activeDayData.weekdayLabel} {activeDayData.day} {monthLabel}
          </div>
          {activeDayData.meals.length === 0 ? (
            <div className="py-1 text-sm text-forest-700">
              No meals planned yet. Tap + to schedule a recipe from your cookbook.
            </div>
          ) : (
            <ul className="divide-y divide-muted">
              {activeDayData.meals.map((meal) => (
                <li
                  key={meal.id}
                  className="flex min-h-[52px] flex-wrap items-center gap-3 py-2.5 sm:flex-nowrap"
                >
                  <Badge variant="soft" className="w-20 justify-center">
                    {meal.slot}
                  </Badge>
                  <div className="min-w-0 flex-1 text-sm">
                    <span className="font-semibold text-foreground">{meal.recipeTitle}</span>
                    {meal.pantryReady ? (
                      <span className="ml-2 text-xs text-forest-700">· In pantry</span>
                    ) : null}
                  </div>
                  <span className="text-xs tabular-nums text-forest-700">{meal.prepDuration}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  )
}
