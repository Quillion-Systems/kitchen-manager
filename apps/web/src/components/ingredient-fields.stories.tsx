import type { Meta, StoryObj } from "@storybook/react-vite"
import { IngredientFields } from "./ingredient-fields"

const INITIAL = [
  { id: "1", name: "Butternut squash", qty: "1", unit: "medium" },
  { id: "2", name: "Unsalted butter", qty: "3", unit: "tbsp" },
  { id: "3", name: "Fresh sage", qty: "10", unit: "leaves" },
]

const meta: Meta<typeof IngredientFields> = {
  title: "Not used yet/IngredientFields",
  component: IngredientFields,
  args: {
    defaultRows: INITIAL,
  },
}

export default meta
type Story = StoryObj<typeof IngredientFields>

export const Interactive: Story = {
  render: (args) => (
    <div className="max-w-md">
      <IngredientFields {...args} />
    </div>
  ),
}
