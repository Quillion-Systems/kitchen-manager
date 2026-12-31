import { Loading, Skeleton } from "./skeleton"

// The meal plan before its entries arrive, in the shapes of the day and week
// views. The title, tabs and week above it are there from the start.

const WIDTHS = ["w-28", "w-40", "w-32", "w-24", "w-36"]
const DAYS = [0, 1, 2, 3, 4, 5, 6]
// How many entries stand in for each meal.
const MEALS = [
  { id: "a", entries: ["w-28", "w-40"] },
  { id: "b", entries: ["w-36"] },
  { id: "c", entries: ["w-40", "w-24"] },
  { id: "d", entries: [] },
]

export function MealPlanLoading({ view }: { view: "day" | "week" }) {
  if (view === "week") {
    return (
      <Loading>
        <div className="flex flex-col gap-4 @4xl:grid @4xl:grid-cols-7 @4xl:gap-2">
          {DAYS.map((day) => (
            <div
              key={day}
              className="flex min-h-22 gap-4 rounded-3xl border border-border bg-surface p-4 @4xl:min-h-[540px] @4xl:flex-col @4xl:gap-5 @4xl:border-0 @4xl:bg-muted @4xl:p-2"
            >
              <Skeleton className="h-14 w-14 rounded-2xl! @4xl:h-11 @4xl:w-full" />
              <Skeleton className={`h-4 self-center @4xl:h-14 @4xl:w-full ${WIDTHS[day % 5]}`} />
            </div>
          ))}
        </div>
      </Loading>
    )
  }
  return (
    <Loading>
      <div className="flex flex-col gap-3 @2xl:grid @2xl:grid-cols-[minmax(0,1fr)_240px] @2xl:gap-6 @4xl:grid-cols-[minmax(0,1fr)_340px] @4xl:gap-8">
        <div className="flex flex-col gap-4 pt-2 pb-3 @2xl:hidden">
          <Skeleton className="my-2.5 h-6 w-36" />
          <Skeleton className="h-14 rounded-2xl!" />
        </div>
        <div className="flex flex-col gap-3">
          <Skeleton className="mt-2 mb-3 hidden h-7 w-44 @2xl:block" />
          {MEALS.map(({ id, entries }) => (
            <div
              key={id}
              className={`rounded-3xl border px-4 @2xl:px-5 ${
                entries.length
                  ? "border-border bg-surface py-2.5"
                  : "border-dashed border-input py-1"
              }`}
            >
              <div className="flex min-h-11 items-center">
                <Skeleton className="h-4 w-20" />
              </div>
              {entries.map((width) => (
                <div
                  key={width}
                  className="flex items-center gap-3 border-t border-border py-2 first-of-type:border-t-0 md:pl-7"
                >
                  <Skeleton className="size-14 rounded-xl!" />
                  <span className="flex flex-col gap-1.5">
                    <Skeleton className={`h-4 ${width}`} />
                    <Skeleton className="h-3 w-16" />
                  </span>
                </div>
              ))}
            </div>
          ))}
        </div>
        <div className="hidden flex-col gap-1 self-start rounded-3xl bg-muted p-2 @2xl:flex">
          {DAYS.map((day) => (
            <div key={day} className="flex min-h-16 items-center gap-3 px-3">
              <Skeleton className="h-9 w-10" />
              <Skeleton className={`h-4 ${WIDTHS[day % 5]}`} />
            </div>
          ))}
        </div>
      </div>
    </Loading>
  )
}
