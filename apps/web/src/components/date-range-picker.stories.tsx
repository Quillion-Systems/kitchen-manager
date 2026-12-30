import type { Meta, StoryObj } from "@storybook/react-vite"
import { DateRangePicker } from "./date-range-picker"

const meta: Meta<typeof DateRangePicker> = {
  title: "Not used yet/DateRangePicker",
  component: DateRangePicker,
}

export default meta
type Story = StoryObj<typeof DateRangePicker>

export const InteractiveCalendarRange: Story = {
  render: () => (
    <div className="max-w-sm">
      <DateRangePicker />
    </div>
  ),
}
