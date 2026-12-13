import type { Meta, StoryObj } from "@storybook/react-vite"
import { QuantityPad } from "./quantity-pad"

const meta: Meta<typeof QuantityPad> = {
  title: "Primitives/QuantityPad",
  component: QuantityPad,
}

export default meta
type Story = StoryObj<typeof QuantityPad>

export const PantryWeightEntry: Story = {
  render: () => (
    <div className="max-w-sm">
      <QuantityPad />
    </div>
  ),
}

export const SavedConfirmation: Story = {
  render: () => (
    <div className="max-w-sm">
      <QuantityPad defaultSaved />
    </div>
  ),
}
