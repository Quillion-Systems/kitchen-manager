import { addDays, planDateLabel, weekDates, weekStart } from "@kitchen-manager/powersync"
import { ChevronLeft, ChevronRight } from "lucide-react"
import type { ReactNode } from "react"
import { Button } from "./button"
import { IconButton } from "./icon-button"

// Moving around the meal plan: a week at a time, or a day at a time on phones.

export type MealPlanNavProps = {
  date: string
  today: string
  onDateChange: (date: string) => void
}

export const jumpLink =
  "min-h-11 shrink-0 rounded-full text-sm font-bold text-primary underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-accent @min-[348px]:mr-2"
const heading =
  "flex-1 text-xl font-extrabold tracking-tight whitespace-nowrap tabular-nums text-foreground @max-[347px]:text-lg"

function Arrows({
  unit,
  onPrevious,
  onNext,
  children,
}: {
  unit: string
  onPrevious: () => void
  onNext: () => void
  // Shown between the arrows.
  children?: ReactNode
}) {
  return (
    <>
      <IconButton
        variant="white"
        aria-label={`Previous ${unit}`}
        onClick={onPrevious}
        className="size-11! shrink-0"
      >
        <ChevronLeft />
      </IconButton>
      {children}
      <IconButton
        variant="white"
        aria-label={`Next ${unit}`}
        onClick={onNext}
        className="size-11! shrink-0"
      >
        <ChevronRight />
      </IconButton>
    </>
  )
}

// "inline" fits beside the page title; "row" has a line to itself.
export function WeekNav({
  date,
  today,
  onDateChange,
  variant = "row",
  back = true,
}: MealPlanNavProps & {
  variant?: "row" | "inline"
  // Offers a way back to this week. The day view has its own way back to today.
  back?: boolean
}) {
  const days = weekDates(weekStart(date))
  const isThisWeek = days.includes(today)
  const range = `${planDateLabel(days[0] ?? date, "monthDay")} – ${planDateLabel(days[6] ?? date, "monthDay")}`
  // Another week opens on its Monday; coming back to this one opens today.
  const go = (by: number) => {
    const monday = addDays(weekStart(date), by)
    onDateChange(weekDates(monday).includes(today) ? today : monday)
  }

  if (variant === "inline") {
    return (
      <nav aria-label="Weeks" className="flex items-center gap-2">
        {isThisWeek || !back ? null : (
          <Button variant="ghost" size="sm" className="h-11" onClick={() => onDateChange(today)}>
            This week
          </Button>
        )}
        <Arrows unit="week" onPrevious={() => go(-7)} onNext={() => go(7)}>
          <span
            aria-live="polite"
            className="min-w-36 text-center text-base font-bold tabular-nums text-foreground"
          >
            {range}
          </span>
        </Arrows>
      </nav>
    )
  }
  return (
    <nav aria-label="Weeks" className="flex items-center gap-1.5">
      <h2 aria-live="polite" className={heading}>
        {range}
      </h2>
      {isThisWeek || !back ? null : (
        <button type="button" onClick={() => onDateChange(today)} className={jumpLink}>
          This week
        </button>
      )}
      <Arrows unit="week" onPrevious={() => go(-7)} onNext={() => go(7)} />
    </nav>
  )
}

export function DayNav({ date, today, onDateChange }: MealPlanNavProps) {
  return (
    <nav aria-label="Days" className="flex items-center gap-1.5">
      <h2 aria-live="polite" className={heading}>
        {date === today ? (
          <>
            Today{" "}
            <span className="font-medium text-muted-foreground">
              {planDateLabel(date, "monthDay")}
            </span>
          </>
        ) : (
          planDateLabel(date)
        )}
      </h2>
      {date === today ? null : (
        <button type="button" onClick={() => onDateChange(today)} className={jumpLink}>
          Back to today
        </button>
      )}
      <Arrows
        unit="day"
        onPrevious={() => onDateChange(addDays(date, -1))}
        onNext={() => onDateChange(addDays(date, 1))}
      />
    </nav>
  )
}
