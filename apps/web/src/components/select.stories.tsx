import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { Select, type SelectOption } from "./select"

const locationOptions: SelectOption[] = [
  { value: "fridge", label: "Fridge" },
  { value: "crisper", label: "Crisper drawer" },
  { value: "freezer", label: "Freezer" },
  { value: "garage-freezer", label: "Garage freezer", note: "Full", disabled: true },
  { value: "pantry", label: "Pantry" },
  { value: "spice-rack", label: "Spice rack" },
  { value: "cupboard", label: "Cupboard" },
  { value: "cellar", label: "Cellar", note: "Full", disabled: true },
]

const meta: Meta<typeof Select> = {
  title: "Primitives/Select",
  component: Select,
  parameters: { layout: "centered" },
  // Needs horizontal room and vertical slack so the opened dropdown has
  // somewhere to render.
  decorators: [
    (Story) => (
      <div className="w-80 pb-96">
        <Story />
      </div>
    ),
  ],
  argTypes: {
    disabled: { control: "boolean" },
  },
  args: {
    options: locationOptions,
    placeholder: "Choose a location",
    onValueChange: () => {},
    value: null,
  },
}
export default meta

type Story = StoryObj<typeof Select>

export const Empty: Story = {}
export const WithSelection: Story = { args: { value: "freezer" } }
export const Disabled: Story = { args: { disabled: true, value: "freezer" } }

// Live interaction — pick a value, see the trigger update + ✓ on the chosen
// option. Also demonstrates that full locations stay visible but can't be picked.
export const Interactive: Story = {
  render: () => {
    const [value, setValue] = useState<string | null>(null)
    return (
      <Select
        options={locationOptions}
        value={value}
        onValueChange={setValue}
        placeholder="Choose a location"
      />
    )
  },
}
