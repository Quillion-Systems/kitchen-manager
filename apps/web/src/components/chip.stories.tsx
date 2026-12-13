import type { Meta, StoryObj } from "@storybook/react-vite"
import { Sparkles } from "lucide-react"
import { useState } from "react"
import { Chip } from "./chip"

const meta: Meta<typeof Chip> = {
  title: "Primitives/Chip",
  component: Chip,
  parameters: { layout: "centered" },
  argTypes: {
    selected: { control: "boolean" },
    disabled: { control: "boolean" },
  },
  args: {
    selected: false,
    children: "Seasonal",
    onToggle: () => {},
  },
}
export default meta

type Story = StoryObj<typeof Chip>

export const Off: Story = {}
export const On: Story = { args: { selected: true } }
export const Disabled: Story = { args: { disabled: true } }

export const WithIcon: Story = {
  args: {
    selected: true,
    children: (
      <>
        <Sparkles className="size-4" strokeWidth={2.5} />
        Seasonal
      </>
    ),
  },
}

// Matches the design file's filter chip row — mix of on/off states with the
// "✱ Seasonal" and "Expiring soon" filters starting selected.
export const FilterRow: Story = {
  parameters: { layout: "padded" },
  render: () => {
    const [state, setState] = useState<Record<string, boolean>>({
      seasonal: true,
      expiringSoon: true,
      lowStock: false,
      fridge: false,
      freezer: false,
      pantry: false,
      vegetarian: false,
    })
    const toggle = (k: string) => () => setState((s) => ({ ...s, [k]: !s[k] }))
    const chips: Array<[string, string, boolean]> = [
      ["seasonal", "✱ Seasonal", state.seasonal ?? false],
      ["expiringSoon", "Expiring soon", state.expiringSoon ?? false],
      ["lowStock", "Running low", state.lowStock ?? false],
      ["fridge", "Fridge", state.fridge ?? false],
      ["freezer", "Freezer", state.freezer ?? false],
      ["pantry", "Pantry", state.pantry ?? false],
      ["vegetarian", "Vegetarian", state.vegetarian ?? false],
    ]
    return (
      <div className="flex max-w-2xl flex-wrap gap-[10px]">
        {chips.map(([key, label, selected]) => (
          <Chip key={key} selected={selected} onToggle={toggle(key)}>
            {label}
          </Chip>
        ))}
      </div>
    )
  },
}
