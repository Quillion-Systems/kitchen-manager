import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { DateSlotPicker } from "./date-slot-picker"

const WEEK_DATES = [
  { value: "1", dayOfWeek: "Mon", dayNumber: 1 },
  { value: "2", dayOfWeek: "Tue", dayNumber: 2 },
  { value: "3", dayOfWeek: "Wed", dayNumber: 3 },
  { value: "4", dayOfWeek: "Thu", dayNumber: 4 },
  { value: "5", dayOfWeek: "Fri", dayNumber: 5 },
  { value: "6", dayOfWeek: "Sat", dayNumber: 6 },
  { value: "7", dayOfWeek: "Sun", dayNumber: 7 },
]

const MEAL_SLOTS = [
  { value: "breakfast", label: "Breakfast" },
  { value: "lunch", label: "Lunch" },
  { value: "snack", label: "Snack" },
  { value: "dinner", label: "Dinner" },
  { value: "prep", label: "Meal prep", disabled: true },
]

const meta: Meta<typeof DateSlotPicker> = {
  title: "Primitives/DateSlotPicker",
  component: DateSlotPicker,
}

export default meta
type Story = StoryObj<typeof DateSlotPicker>

export const MealPlanSlotPicker: Story = {
  render: () => {
    const [date, setDate] = useState("4")
    const [slot, setSlot] = useState("dinner")
    return (
      <div className="max-w-2xl">
        <DateSlotPicker
          dates={WEEK_DATES}
          selectedDate={date}
          onDateChange={setDate}
          slots={MEAL_SLOTS}
          selectedSlot={slot}
          onSlotChange={setSlot}
        />
      </div>
    )
  },
}
