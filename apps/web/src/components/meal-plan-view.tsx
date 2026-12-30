import {
  type MealSlotRow,
  type Plan,
  type PlanEntryForm,
  type PlanEntryRow,
  planDateLabel,
} from "@kitchen-manager/powersync"
import { Settings2 } from "lucide-react"
import { type ReactNode, useEffect, useState } from "react"
import { IconButton } from "./icon-button"
import { type AddResult, MealPlanAdd, type MealPlanChoices } from "./meal-plan-add"
import { MealPlanDay } from "./meal-plan-day"
import type { EntryActions } from "./meal-plan-entry"
import { WeekNav } from "./meal-plan-nav"
import { MealPlanWeekView } from "./meal-plan-week"
import { SegmentedControl } from "./segmented-control"
import { Sheet } from "./sheet"
import { Tabs } from "./tabs"

// The Meal plan page, a day or a week at a time. It takes the rows of
// `planQueryFor` and MEAL_SLOTS_QUERY as they are, and its callbacks line up
// with addPlanEntry, movePlanEntry and deletePlanEntry. It lays itself out by
// the room it has, not the window, so a sidebar beside it is fine.

export type MealPlanMode = "day" | "week"

export type MealPlanViewProps = EntryActions &
  MealPlanChoices & {
    view: MealPlanMode
    onViewChange: (view: MealPlanMode) => void
    // The day shown, or a day of the week shown.
    date: string
    today: string
    onDateChange: (date: string) => void
    // The Household and Personal tabs. Leave out while the household is one
    // person: there's only one plan then.
    plan?: Plan
    onPlanChange?: (plan: Plan) => void
    // Entries of the shown plan, for the whole week around `date`.
    entries: PlanEntryRow[]
    slots: MealSlotRow[]
    loading?: boolean
    onAdd: (
      place: { date: string; slot: MealSlotRow | null },
      form: PlanEntryForm,
    ) => AddResult | Promise<AddResult>
    onEditSlots: () => void
    // A Toast, floated above everything else, e.g. Undo after removing.
    toast?: ReactNode
  }

type Adding = { date: string; slot: MealSlotRow | null; askSlot: boolean }

const PLANS = [
  { value: "household", label: "Household" },
  { value: "personal", label: "Personal" },
]

export function MealPlanView({
  view,
  onViewChange,
  date,
  today,
  onDateChange,
  plan,
  onPlanChange,
  entries,
  slots,
  loading = false,
  recipes,
  products,
  unitsFor,
  onAdd,
  onEditSlots,
  toast,
  ...actions
}: MealPlanViewProps) {
  const [adding, setAdding] = useState<Adding | null>(null)
  const nav = { date, today, onDateChange }
  const shared = { ...actions, date, today, entries, slots }
  const slotName = adding?.slot?.name ?? "Other"

  return (
    <>
      <div className="@container w-full">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 pb-20 @2xl:gap-5">
          <div className="flex min-h-12 items-center gap-3 @max-[347px]:gap-2">
            <h1 className="flex-1 text-3xl font-extrabold tracking-tight whitespace-nowrap text-foreground @max-[347px]:text-xl">
              Meal plan
            </h1>
            <div className="hidden @4xl:block">
              <WeekNav {...nav} variant="inline" />
            </div>
            <SegmentedControl
              value={view}
              onValueChange={onViewChange}
              options={[
                { value: "day", label: "Day" },
                { value: "week", label: "Week" },
              ]}
              className="w-34! shrink-0 @2xl:w-44!"
            />
            <IconButton
              variant="white"
              aria-label="Edit meal slots"
              title="Edit meal slots"
              onClick={onEditSlots}
              className="shrink-0"
            >
              <Settings2 />
            </IconButton>
          </div>

          {plan ? (
            <Tabs
              value={plan}
              onValueChange={(value) => onPlanChange?.(value as Plan)}
              options={PLANS}
            />
          ) : null}

          {/* Below the board's width the week gets a line to itself, except on
              phones in day view, where the day has its own. */}
          <div
            className={`@4xl:hidden ${
              view === "day"
                ? "hidden @2xl:block"
                : "sticky top-14 z-10 -mx-4 bg-background px-4 py-2 md:top-0"
            }`}
          >
            <WeekNav {...nav} />
          </div>

          {loading ? (
            <div role="status" className="flex flex-col gap-3">
              <span className="sr-only">Loading your meal plan</span>
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-20 animate-pulse rounded-3xl bg-muted motion-reduce:animate-none"
                />
              ))}
            </div>
          ) : view === "day" ? (
            <MealPlanDay
              {...shared}
              onDateChange={onDateChange}
              onAddTo={(day, slot) => setAdding({ date: day, slot, askSlot: false })}
            />
          ) : (
            <MealPlanWeekView
              {...shared}
              onOpenDay={(day) => {
                onDateChange(day)
                onViewChange("day")
              }}
              onAddTo={(day, slot) => setAdding({ date: day, slot, askSlot: true })}
            />
          )}
        </div>
      </div>

      <Sheet
        open={adding !== null}
        title={adding?.askSlot || !slots.length ? "Add to plan" : `Add to ${slotName}`}
        description={
          adding
            ? `${adding.date === today ? "Today, " : ""}${planDateLabel(adding.date)}`
            : undefined
        }
        onClose={() => setAdding(null)}
      >
        {adding ? (
          <MealPlanAdd
            recipes={recipes}
            products={products}
            unitsFor={unitsFor}
            slots={slots}
            slot={adding.slot}
            askSlot={adding.askSlot}
            onAdd={async (slot, form) => {
              const problem = await onAdd({ date: adding.date, slot }, form)
              if (problem) return problem
              setAdding(null)
            }}
          />
        ) : null}
      </Sheet>

      {toast ? (
        <div className="fixed inset-x-3 bottom-24 z-30 flex justify-center md:bottom-8">
          {toast}
        </div>
      ) : null}
    </>
  )
}

const VIEW_KEY = "meal-plan-view"

// Day or Week, whichever was used last on this device. Starts on Day.
export function useMealPlanMode(): [MealPlanMode, (view: MealPlanMode) => void] {
  const [view, setView] = useState<MealPlanMode>("day")
  // Read after mounting: the server can't know it.
  useEffect(() => {
    if (localStorage.getItem(VIEW_KEY) === "week") setView("week")
  }, [])
  return [
    view,
    (next) => {
      setView(next)
      localStorage.setItem(VIEW_KEY, next)
    },
  ]
}
