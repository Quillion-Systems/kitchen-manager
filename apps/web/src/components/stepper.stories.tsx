import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { Stepper } from "./stepper"

function Interactive({ initial, min, max }: { initial: number; min?: number; max?: number }) {
  const [value, setValue] = useState(initial)
  return (
    <div className="flex items-center gap-3">
      <span className="w-8 text-center text-[15px] font-bold text-foreground">{value}</span>
      <Stepper
        value={value}
        onChange={setValue}
        min={min}
        max={max}
        decrementLabel="Decrease"
        incrementLabel="Increase"
      />
    </div>
  )
}

const meta: Meta<typeof Stepper> = {
  title: "Primitives/Stepper",
  component: Stepper,
  parameters: { layout: "centered" },
}
export default meta

type Story = StoryObj<typeof Stepper>

export const Default: Story = { render: () => <Interactive initial={4} /> }

// Buttons disable at the bounds.
export const AtMinimum: Story = { render: () => <Interactive initial={1} /> }
export const AtMaximum: Story = { render: () => <Interactive initial={10} max={10} /> }
