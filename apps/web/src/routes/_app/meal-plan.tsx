import { planDate, planDateSchema, weekStart } from "@kitchen-manager/powersync"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { MealPlanWeek } from "#/components/meal-plan"
import { Page } from "#/components/page"

// ?week=2026-12-14 keeps the week shown across reloads and in links. Any date
// works; it's shown as the week (Monday to Sunday) it falls in.
export const Route = createFileRoute("/_app/meal-plan")({
  component: MealPlan,
  validateSearch: (search: Record<string, unknown>): { week?: string } => {
    const week = planDateSchema.safeParse(search.week)
    return week.success ? { week: week.data } : {}
  },
})

function MealPlan() {
  const { week } = Route.useSearch()
  const navigate = useNavigate({ from: "/meal-plan" })
  return (
    <Page title="Meal plan">
      <MealPlanWeek
        week={weekStart(week ?? planDate())}
        onWeek={(date) => navigate({ search: { week: weekStart(date) } })}
      />
    </Page>
  )
}
