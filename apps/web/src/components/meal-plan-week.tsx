import {
  dayGroups,
  type MealSlotRow,
  nextEmptySlot,
  type PlanEntryRow,
  planDateLabel,
  weekDates,
  weekStart,
} from "@kitchen-manager/powersync"
import { Plus } from "lucide-react"
import { Button } from "./button"
import { IconButton } from "./icon-button"
import { dayZone, mealZone } from "./meal-plan-drag"
import { type EntryActions, EntryBlock } from "./meal-plan-entry"
import { MotionList } from "./motion"

// The whole week: seven columns where they fit, a list of days where they
// don't. Only meals with something in them show. Sized by its container, so it
// needs an `@container` around it (MealPlanView is one).

export type MealPlanWeekViewProps = EntryActions & {
  // Any day of the week shown.
  date: string
  today: string
  entries: PlanEntryRow[]
  slots: MealSlotRow[]
  // The entry being dragged.
  heldId?: string | null
  onOpenDay: (date: string) => void
  // Asks to add something to a day. `slot` is the suggested meal, its first
  // empty one; null is Other.
  onAddTo: (date: string, slot: MealSlotRow | null) => void
}

const ring = "outline-none focus-visible:ring-3 focus-visible:ring-accent"

export function MealPlanWeekView({
  date,
  today,
  entries,
  slots,
  heldId,
  onOpenDay,
  onAddTo,
  ...actions
}: MealPlanWeekViewProps) {
  const days = weekDates(weekStart(date)).map((day) => {
    const groups = dayGroups(
      entries.filter((entry) => entry.date === day),
      slots,
    )
    return {
      day,
      isToday: day === today,
      label: planDateLabel(day),
      filled: groups.filter((group) => group.entries.length > 0),
      add: () => onAddTo(day, nextEmptySlot(groups)),
    }
  })

  return (
    <>
      <ol className="flex flex-col gap-4 @4xl:hidden">
        {days.map(({ day, isToday, label, filled, add }) => (
          <li
            key={day}
            className={`flex items-start rounded-3xl bg-surface pr-1 ${isToday ? "ring-2 ring-primary" : "border border-border"}`}
          >
            <button
              type="button"
              aria-label={`Open ${label}`}
              onClick={() => onOpenDay(day)}
              className={`flex min-h-22 min-w-0 flex-1 items-start gap-4 rounded-3xl p-4 pr-0 text-left ${ring}`}
            >
              <span
                className={`w-14 shrink-0 rounded-2xl py-1.5 text-center ${isToday ? "bg-primary text-accent" : "text-foreground"}`}
              >
                <span className="block text-xs">
                  {isToday ? "Today" : planDateLabel(day, "weekday")}
                </span>
                <span className="block text-xl leading-tight font-extrabold tabular-nums">
                  {planDateLabel(day, "number")}
                </span>
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-5 self-center py-1">
                {filled.map((group) => (
                  <span
                    key={group.slot?.id ?? "other"}
                    className="flex flex-col gap-1.5 text-base leading-snug font-semibold text-foreground"
                  >
                    {group.label ? (
                      <span className="text-sm font-medium text-muted-foreground">
                        {group.label}
                      </span>
                    ) : null}
                    {group.entries.map((entry) => (
                      <span key={entry.id} className="[overflow-wrap:anywhere]">
                        {entry.display_name}
                      </span>
                    ))}
                  </span>
                ))}
                {filled.length ? null : (
                  <span className="text-base text-muted-foreground">Nothing planned</span>
                )}
              </span>
            </button>
            <IconButton
              variant="ghost"
              aria-label={`Add to ${label}`}
              onClick={add}
              className="mt-5 shrink-0"
            >
              <Plus />
            </IconButton>
          </li>
        ))}
      </ol>

      <ol className="hidden grid-cols-7 gap-2 @4xl:grid">
        {days.map(({ day, isToday, label, filled, add }, column) => (
          <li
            key={day}
            data-zone={dayZone(day)}
            aria-label={label}
            className={`flex min-h-[540px] min-w-0 flex-col gap-5 rounded-3xl p-2 ${isToday ? "bg-surface ring-2 ring-primary" : "bg-muted"}`}
          >
            <h2>
              <button
                type="button"
                aria-label={`Open ${label}`}
                title="Open this day"
                onClick={() => onOpenDay(day)}
                className={`flex min-h-11 w-full items-center justify-between rounded-2xl px-2.5 transition-colors ${ring} ${
                  isToday
                    ? "bg-primary text-accent hover:bg-forest-900"
                    : "text-foreground hover:bg-soft"
                }`}
              >
                <span className="text-sm font-semibold">
                  {isToday ? "Today" : planDateLabel(day, "weekday")}
                </span>
                <span className="text-xl font-extrabold tabular-nums">
                  {planDateLabel(day, "number")}
                </span>
              </button>
            </h2>
            {filled.map((group) => (
              <section
                key={group.slot?.id ?? "other"}
                data-zone={mealZone(day, group.slot)}
                aria-label={group.label ?? "Plan"}
                className="flex flex-col gap-2"
              >
                {group.label ? (
                  <h3 className="px-1 text-xs font-semibold [overflow-wrap:anywhere] text-forest-700">
                    {group.label}
                  </h3>
                ) : null}
                <ul className="flex flex-col gap-2">
                  <MotionList>
                    {group.entries.map((entry, index) => (
                      <EntryBlock
                        key={entry.id}
                        entries={group.entries}
                        index={index}
                        heldId={heldId}
                        menuAlign={column < 2 ? "start" : "end"}
                        {...actions}
                      />
                    ))}
                  </MotionList>
                </ul>
              </section>
            ))}
            <Button
              variant="ghost"
              size="sm"
              aria-label={`Add to ${label}`}
              onClick={add}
              className="mt-auto h-11 w-full"
            >
              <Plus aria-hidden="true" className="size-4" />
              Add
            </Button>
          </li>
        ))}
      </ol>
    </>
  )
}
