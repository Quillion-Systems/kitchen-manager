import type { Meta, StoryObj } from "@storybook/react-vite"
import { DonutChart } from "./donut-chart"

const meta: Meta<typeof DonutChart> = {
  title: "Not used yet/DonutChart",
  component: DonutChart,
  args: {
    centerValue: "48",
    centerCaption: "items stocked",
    slices: [
      { id: "pantry", label: "Dry pantry", value: 26, tone: "primary" },
      { id: "fridge", label: "Fridge", value: 15, tone: "sage" },
      { id: "freezer", label: "Freezer", value: 7, tone: "accent" },
    ],
  },
}

export default meta
type Story = StoryObj<typeof DonutChart>

export const PantryByStorageLocation: Story = {
  render: (args) => (
    <div className="max-w-sm">
      <DonutChart {...args} />
    </div>
  ),
}
