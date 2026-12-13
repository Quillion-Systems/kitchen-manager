import type { Meta, StoryObj } from "@storybook/react-vite"
import { MealPlanCalendar, type MealPlanDayData, type PlannedMealEntry } from "./meal-plan-calendar"

const FALLBACK_MEAL: Omit<PlannedMealEntry, "id"> = {
  slot: "Dinner",
  recipeTitle: "Thai green vegetable curry",
  prepDuration: "35 min",
  pantryReady: true,
}

const SAMPLE_MEALS: ReadonlyArray<Omit<PlannedMealEntry, "id">> = [
  {
    slot: "Breakfast",
    recipeTitle: "Berry overnight oats",
    prepDuration: "5 min",
    pantryReady: true,
  },
  {
    slot: "Lunch",
    recipeTitle: "Chickpea & herb wraps",
    prepDuration: "15 min",
    pantryReady: true,
  },
  FALLBACK_MEAL,
  {
    slot: "Dinner",
    recipeTitle: "Roasted squash & brown butter pasta",
    prepDuration: "45 min",
    pantryReady: false,
  },
  {
    slot: "Prep",
    recipeTitle: "Wash greens & cook jasmine rice",
    prepDuration: "25 min",
    pantryReady: true,
  },
]

const WEEKDAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]

const OCTOBER_MEAL_PLAN: MealPlanDayData[] = Array.from({ length: 31 }, (_, idx) => {
  const day = idx + 1
  const dow = (3 + day - 1) % 7
  const mealCount = dow === 0 && day > 20 ? 0 : dow >= 5 ? 3 : 2
  const meals = Array.from({ length: mealCount }, (__, mIdx) => {
    const template = SAMPLE_MEALS[(day + mIdx) % SAMPLE_MEALS.length] ?? FALLBACK_MEAL
    return {
      ...template,
      id: `${day}-${mIdx}`,
    }
  })
  return {
    day,
    weekdayLabel: WEEKDAY_NAMES[dow] ?? "Monday",
    meals,
  }
})

const meta: Meta<typeof MealPlanCalendar> = {
  title: "Primitives/MealPlanCalendar",
  component: MealPlanCalendar,
  args: {
    monthLabel: "October",
    yearLabel: "2026",
    startOffset: 3,
    days: OCTOBER_MEAL_PLAN,
    defaultSelectedDay: 3,
  },
}

export default meta
type Story = StoryObj<typeof MealPlanCalendar>

export const MonthlyMealPlan: Story = {
  render: (args) => (
    <div className="max-w-2xl">
      <MealPlanCalendar {...args} />
    </div>
  ),
}
