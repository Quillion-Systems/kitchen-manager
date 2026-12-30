import type { Meta, StoryObj } from "@storybook/react-vite"
import { SwipeToComplete } from "./swipe-to-complete"

const meta: Meta<typeof SwipeToComplete> = {
  title: "Not used yet/SwipeToComplete",
  component: SwipeToComplete,
}

export default meta
type Story = StoryObj<typeof SwipeToComplete>

export const FinishCookingAndDeductPantry: Story = {
  render: () => (
    <div className="flex max-w-md flex-col gap-4 rounded-3xl bg-primary p-6 text-cream-50">
      <div className="text-xs uppercase tracking-[0.06em] text-forest-400">
        Hands-free cook mode
      </div>
      <p className="text-sm text-soft">
        Prevents accidental taps with messy hands — drag across to finish cooking and deduct used
        ingredients from your pantry.
      </p>
      <SwipeToComplete />
    </div>
  ),
}

export const CompletedState: Story = {
  render: () => (
    <div className="max-w-md rounded-3xl bg-primary p-6">
      <SwipeToComplete defaultCompleted />
    </div>
  ),
}
