import type { Meta, StoryObj } from "@storybook/react-vite"
import { BarChart, type BarChartSeries } from "./bar-chart"

const KITCHEN_SERIES: BarChartSeries[] = [
  {
    key: "meals",
    label: "Meals cooked",
    unitCaption: "Home-cooked meals this week",
    data: [
      { label: "Mon", value: 2 },
      { label: "Tue", value: 3 },
      { label: "Wed", value: 2 },
      { label: "Thu", value: 1 },
      { label: "Fri", value: 0 },
      { label: "Sat", value: 3 },
      { label: "Sun", value: 4 },
    ],
  },
  {
    key: "pantry",
    label: "Pantry used",
    unitCaption: "Pantry items used before expiry",
    data: [
      { label: "Mon", value: 5 },
      { label: "Tue", value: 8 },
      { label: "Wed", value: 6 },
      { label: "Thu", value: 4 },
      { label: "Fri", value: 2 },
      { label: "Sat", value: 9 },
      { label: "Sun", value: 12 },
    ],
  },
]

const meta: Meta<typeof BarChart> = {
  title: "Not used yet/BarChart",
  component: BarChart,
  args: {
    series: KITCHEN_SERIES,
    defaultSeriesKey: "pantry",
  },
}

export default meta
type Story = StoryObj<typeof BarChart>

export const HomeCookingAndPantryUsage: Story = {
  render: (args) => (
    <div className="max-w-2xl">
      <BarChart {...args} />
    </div>
  ),
}
