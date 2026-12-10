import type { Meta, StoryObj } from "@storybook/react-vite"
import { Clock } from "lucide-react"
import { FactTile } from "./fact-tile"
import { Stepper } from "./stepper"

const meta: Meta<typeof FactTile> = {
  title: "Primitives/FactTile",
  component: FactTile,
  parameters: { layout: "padded" },
  decorators: [
    (Story) => (
      <dl className="grid max-w-[480px] grid-cols-2 gap-3">
        <Story />
      </dl>
    ),
  ],
  args: { label: "Prep", value: "15 min" },
}
export default meta

type Story = StoryObj<typeof FactTile>

export const Default: Story = {}

export const WithIcon: Story = {
  args: { label: "Total", value: "40 min", icon: <Clock /> },
}

// The action slot holds a control, like the recipe servings stepper.
export const WithStepper: Story = {
  args: {
    label: "Serves",
    value: 4,
    className: "col-span-2",
    action: (
      <Stepper
        value={4}
        onChange={() => {}}
        decrementLabel="Fewer servings"
        incrementLabel="More servings"
      />
    ),
  },
}
