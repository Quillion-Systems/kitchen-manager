import {
  addDays,
  type MealSlotRow,
  type Plan,
  type PlanEntryForm,
  type PlanEntryRow,
  type PlanSpot,
  planDateLabel,
  slotFor,
} from "@kitchen-manager/powersync"
import { Settings2 } from "lucide-react"
import { type ReactNode, useEffect, useRef, useState } from "react"
import { IconButton } from "./icon-button"
import { type AddResult, MealPlanAdd, type MealPlanChoices } from "./meal-plan-add"
import { MealPlanDay } from "./meal-plan-day"
import { useEntryDrag } from "./meal-plan-drag"
import type { EntryActions } from "./meal-plan-entry"
import { MealPlanLoading } from "./meal-plan-loading"
import { WeekNav } from "./meal-plan-nav"
import { MealPlanWeekView } from "./meal-plan-week"
import { SegmentedControl } from "./segmented-control"
import { Sheet } from "./sheet"
import { Tabs } from "./tabs"
import { ToastArea } from "./toast-area"

// The Meal plan page, a day or a week at a time. It takes the rows of
// `planQueryFor` and MEAL_SLOTS_QUERY as they are, and its callbacks line up
// with addPlanEntry, placePlanEntry and deletePlanEntry. It lays itself out by
// the room it has, not the window, so a sidebar beside it is fine.

export type MealPlanMode = "day" | "week"

export type MealPlanViewProps = Pick<EntryActions, "onRemove" | "onOpenEntry"> &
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
    // Moves an entry to any meal of any day: dragged there, or sent to the next
    // day from its menu.
    onMove: (entry: PlanEntryRow, spot: PlanSpot) => void
    onEditSlots: () => void
    // A Toast, floated above everything else, e.g. Undo after removing. Give it a
    // `key` that changes with each message, so its countdown starts again.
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
  onMove,
  onRemove,
  onOpenEntry,
  onEditSlots,
  toast,
}: MealPlanViewProps) {
  const [adding, setAdding] = useState<Adding | null>(null)
  const box = useRef<HTMLDivElement>(null)
  const drag = useEntryDrag(box, entries, slots, onMove)
  const nav = { date, today, onDateChange }
  const slotOf = (entry: PlanEntryRow) => {
    const id = slotFor(entry, slots)
    return slots.find((slot) => slot.id === id) ?? null
  }
  const shared = {
    date,
    today,
    slots,
    entries: drag.entries,
    heldId: drag.heldId,
    onRemove,
    onOpenEntry,
    onNextDay: (entry: PlanEntryRow) =>
      onMove(entry, { date: addDays(entry.date, 1), slot: slotOf(entry), before: null }),
    onStep: (meal: PlanEntryRow[], index: number, delta: -1 | 1) => {
      const entry = meal[index]
      if (!entry || !meal[index + delta]) return
      const before = meal[delta === -1 ? index - 1 : index + 2]?.id ?? null
      onMove(entry, { date: entry.date, slot: slotOf(entry), before })
    },
  }
  const slotName = adding?.slot?.name ?? "Other"

  return (
    <>
      {/* A row pressed while something is open beside the page switches to it. */}
      <div ref={box} {...drag.handlers} data-drawer-list className="@container w-full">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 pb-20 @2xl:gap-5">
          <div className="flex min-h-12 items-center gap-3 @max-[347px]:gap-2">
            <h1 className="flex-1 text-3xl font-extrabold tracking-tight whitespace-nowrap text-foreground @max-[347px]:text-xl">
              Meal plan
            </h1>
            <div className="hidden @4xl:block">
              <WeekNav {...nav} variant="inline" back={view === "week"} />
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
            <WeekNav {...nav} back={view === "week"} />
          </div>

          {loading ? (
            <MealPlanLoading view={view} />
          ) : view === "day" ? (
            <MealPlanDay
              key={plan}
              {...shared}
              overDate={drag.overDate}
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

      <ToastArea>{toast}</ToastArea>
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
