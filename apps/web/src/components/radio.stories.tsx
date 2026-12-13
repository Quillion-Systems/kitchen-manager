import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { Radio, type RadioOption } from "./radio"

// Where a new item gets stored.
const storageOptions: RadioOption[] = [
  { value: "fridge", label: "Fridge", note: "Keeps about a week" },
  { value: "freezer", label: "Freezer", note: "Keeps up to 3 months" },
  { value: "pantry", label: "Pantry", note: "Cool, dry shelf" },
]

const meta: Meta<typeof Radio> = {
  title: "Primitives/Radio",
  component: Radio,
  parameters: { layout: "centered" },
  decorators: [
    (Story) => (
      <div className="w-96">
        <Story />
      </div>
    ),
  ],
  args: {
    options: storageOptions,
    value: null,
    onValueChange: () => {},
  },
}
export default meta

type Story = StoryObj<typeof Radio>

export const Empty: Story = {}
export const WithSelection: Story = { args: { value: "freezer" } }

export const WithoutNotes: Story = {
  args: {
    options: [
      { value: "sm", label: "Small" },
      { value: "md", label: "Medium" },
      { value: "lg", label: "Large" },
    ],
    value: "md",
  },
}

export const WithDisabledOption: Story = {
  args: {
    options: [
      { value: "fridge", label: "Fridge", note: "Keeps about a week" },
      { value: "freezer", label: "Freezer", note: "Full, make room first", disabled: true },
      { value: "pantry", label: "Pantry", note: "Cool, dry shelf" },
    ],
    value: "fridge",
  },
}

// Tab in and use arrow keys to roam the group, or click to pick directly.
export const Interactive: Story = {
  render: () => {
    const [value, setValue] = useState<string | null>(null)
    return <Radio options={storageOptions} value={value} onValueChange={setValue} />
  },
}
