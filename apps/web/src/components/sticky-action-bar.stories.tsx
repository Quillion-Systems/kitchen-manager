import type { Meta, StoryObj } from "@storybook/react-vite"
import { StickyActionBar } from "./sticky-action-bar"

const meta: Meta<typeof StickyActionBar> = {
  title: "Not used yet/StickyActionBar",
  component: StickyActionBar,
  args: {
    eyebrow: "3 missing ingredients",
    value: "Thai green curry",
    actionLabel: "Add to list",
  },
}

export default meta
type Story = StoryObj<typeof StickyActionBar>

export const MissingIngredientsBar: Story = {
  render: (args) => (
    <div className="max-w-md rounded-3xl bg-soft p-5 sm:p-7">
      <StickyActionBar {...args} />
    </div>
  ),
}

export const ShoppingTripCheckout: Story = {
  render: () => (
    <div className="max-w-md rounded-3xl bg-soft p-5 sm:p-7">
      <StickyActionBar
        eyebrow="11 items checked off"
        value="Weekly grocery run"
        actionLabel="Move to pantry"
      />
    </div>
  ),
}
