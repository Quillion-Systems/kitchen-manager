import type { Meta, StoryObj } from "@storybook/react-vite"
import { Checklist } from "./checklist"

const MEAL_PREP_TASKS = [
  { id: "1", label: "Check fridge for items expiring this week", checked: true },
  { id: "2", label: "Wash & dry salad greens for lunches", checked: true },
  { id: "3", label: "Cook a batch of jasmine rice" },
  { id: "4", label: "Press & marinate tofu for Monday stir-fry" },
  { id: "5", label: "Portion berry overnight oats (4 jars)" },
  { id: "6", label: "Restock olive oil & spice jars from pantry" },
]

const meta: Meta<typeof Checklist> = {
  title: "Not used yet/Checklist",
  component: Checklist,
  args: {
    items: MEAL_PREP_TASKS,
  },
}

export default meta
type Story = StoryObj<typeof Checklist>

export const SundayMealPrepChecklist: Story = {
  render: (args) => (
    <div className="max-w-md">
      <Checklist {...args} />
    </div>
  ),
}
