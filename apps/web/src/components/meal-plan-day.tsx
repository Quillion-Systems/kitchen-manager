import {
  dayGroups,
  type MealSlotRow,
  mainEntry,
  type PlanEntryRow,
  planDateLabel,
  weekDates,
  weekStart,
} from "@kitchen-manager/powersync"
import { Plus } from "lucide-react"
import { motion } from "motion/react"
import { Button } from "./button"
import { dayZone, mealZone } from "./meal-plan-drag"
import { type EntryActions, EntryRow } from "./meal-plan-entry"
import { DayNav, jumpLink, type MealPlanNavProps } from "./meal-plan-nav"
import { ENTER, MotionList } from "./motion"

// One day of the meal plan, meal by meal. With room, the rest of the week sits
// beside it; on a phone it's a strip of dates above. Sized by its container, so
// it needs an `@container` around it (MealPlanView is one).

export type MealPlanDayProps = MealPlanNavProps &
  EntryActions & {
    // This week's entries, for the plan being shown.
    entries: PlanEntryRow[]
    slots: MealSlotRow[]
    // The entry being dragged and the day it's over.
    heldId?: string | null
    overDate?: string | null
    // Asks to add something. `slot` is null for Other.
    onAddTo: (date: string, slot: MealSlotRow | null) => void
  }

const ring = "outline-none focus-visible:ring-3 focus-visible:ring-accent"

export function MealPlanDay({
  date,
  today,
  onDateChange,
  entries,
  slots,
  heldId,
  overDate,
  onAddTo,
  ...actions
}: MealPlanDayProps) {
  const days = weekDates(weekStart(date)).map((day) => {
    const planned = entries.filter((entry) => entry.date === day)
    return { day, count: planned.length, groups: dayGroups(planned, slots) }
  })
  const groups = days.find(({ day }) => day === date)?.groups ?? []
  const nav = { date, today, onDateChange }
  // Another day is somewhere to drop what's being dragged.
  const target = (day: string) => (day === date ? undefined : dayZone(day))
  const landing = (day: string) => (day === overDate && day !== date ? "ring-3 ring-accent" : "")

  return (
    <div className="flex flex-col gap-3 @2xl:grid @2xl:grid-cols-[minmax(0,1fr)_240px] @2xl:items-start @2xl:gap-6 @4xl:grid-cols-[minmax(0,1fr)_340px] @4xl:gap-8">
      {/* Stays in view under AppNav's 56px top bar. */}
      <div className="sticky top-14 z-10 -mx-4 flex flex-col gap-4 bg-background px-4 pt-2 pb-3 md:top-0 @2xl:hidden">
        <DayNav {...nav} />
        <fieldset aria-label="Days this week" className="m-0 grid grid-cols-7 gap-1 border-0 p-0">
          {days.map(({ day, count }) => {
            const active = day === date
            return (
              <button
                key={day}
                type="button"
                data-zone={target(day)}
                aria-pressed={active}
                aria-label={`${planDateLabel(day)}, ${count || "nothing"} planned`}
                onClick={() => onDateChange(day)}
                className={`flex h-14 min-w-0 flex-col items-center justify-center rounded-2xl ${ring} ${landing(day)} ${
                  active
                    ? "bg-primary text-accent"
                    : day === today
                      ? "bg-soft text-primary"
                      : "text-foreground"
                }`}
              >
                <span className="text-xs">{planDateLabel(day, "weekday").slice(0, 2)}</span>
                <span className="text-base leading-tight font-bold tabular-nums">
                  {planDateLabel(day, "number")}
                </span>
                <span
                  className={`mt-0.5 size-1.5 rounded-full ${
                    count ? (active ? "bg-accent" : "bg-forest-700") : "bg-transparent"
                  }`}
                />
              </button>
            )
          })}
        </fieldset>
      </div>

      <div className="flex min-w-0 flex-col gap-4">
        <div className="hidden min-h-11 items-center justify-between gap-3 @2xl:flex">
          <h2 className="text-2xl font-extrabold tracking-tight text-foreground">
            {date === today ? "Today" : planDateLabel(date, "day")}{" "}
            <span className="font-medium text-muted-foreground">
              {planDateLabel(date, date === today ? "short" : "monthDay")}
            </span>
          </h2>
          {date === today ? null : (
            <button type="button" onClick={() => onDateChange(today)} className={jumpLink}>
              Back to today
            </button>
          )}
        </div>
        {/* A new day comes in as a fresh list. */}
        <motion.div
          key={date}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={ENTER}
          className="flex flex-col gap-3"
        >
          {groups.map((group) => {
            const filled = group.entries.length > 0
            // Other stays out of the way until something is in it.
            if (!group.slot && group.label && !filled) return null
            const where = [group.label, date === today ? "today" : planDateLabel(date)]
              .filter(Boolean)
              .join(", ")
            return (
              <section
                key={group.slot?.id ?? "other"}
                data-zone={mealZone(date, group.slot)}
                aria-label={group.label ?? "Plan"}
                className={`rounded-3xl border px-4 @2xl:px-5 ${
                  filled ? "border-border bg-surface py-2.5" : "border-dashed border-input py-1"
                }`}
              >
                <div className="flex min-h-11 items-center justify-between gap-3">
                  <h3
                    className={`min-w-0 text-base [overflow-wrap:anywhere] ${filled ? "font-extrabold text-foreground" : "font-semibold text-muted-foreground"}`}
                  >
                    {group.label ?? (filled ? "Planned" : "Nothing planned")}
                  </h3>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Add to ${where}`}
                    onClick={() => onAddTo(date, group.slot)}
                    className="-mr-2 h-11 shrink-0"
                  >
                    <Plus aria-hidden="true" className="size-4" />
                    Add
                  </Button>
                </div>
                <ul>
                  <MotionList>
                    {group.entries.map((entry, index) => (
                      <EntryRow
                        key={entry.id}
                        entries={group.entries}
                        index={index}
                        heldId={heldId}
                        {...actions}
                      />
                    ))}
                  </MotionList>
                </ul>
              </section>
            )
          })}
          {slots.length > 0 && groups.at(-1)?.entries.length === 0 ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onAddTo(date, null)}
              className="h-11 self-start"
            >
              <Plus aria-hidden="true" className="size-4" />
              Add something else
            </Button>
          ) : null}
        </motion.div>
      </div>

      <fieldset
        aria-label="Days this week"
        className="sticky top-6 m-0 hidden min-w-0 flex-col gap-1 rounded-3xl border-0 bg-muted p-2 @2xl:flex"
      >
        {days.map(({ day, count, groups: planned }) => {
          const active = day === date
          return (
            <button
              key={day}
              type="button"
              data-zone={target(day)}
              aria-pressed={active}
              onClick={() => onDateChange(day)}
              className={`flex min-h-16 items-center gap-3 rounded-2xl px-3 text-left transition-colors ${ring} ${landing(day)} ${
                active
                  ? "bg-primary text-accent"
                  : day === today
                    ? "bg-soft text-primary"
                    : "text-foreground hover:bg-border"
              }`}
            >
              <span className="w-10 shrink-0 text-center">
                <span className="block text-xs">
                  {day === today ? "Today" : planDateLabel(day, "weekday")}
                </span>
                <span className="block text-lg leading-tight font-extrabold tabular-nums">
                  {planDateLabel(day, "number")}
                </span>
              </span>
              <span className="min-w-0 flex-1">
                <span
                  className={`block truncate text-sm ${count ? "font-semibold" : active ? "" : "text-muted-foreground"}`}
                >
                  {mainEntry(planned)?.display_name ?? "Nothing planned"}
                </span>
                {count > 1 ? (
                  <span
                    className={`text-xs tabular-nums ${active ? "text-soft" : "text-muted-foreground"}`}
                  >
                    and {count - 1} more
                  </span>
                ) : null}
              </span>
            </button>
          )
        })}
      </fieldset>
    </div>
  )
}
