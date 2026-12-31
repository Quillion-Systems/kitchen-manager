import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { expect } from "storybook/test"
import { amountText, quantitySteps, unitWord } from "./pantry-items"
import { QuantityField } from "./quantity-field"

function Demo({ start, unit, max }: { start: number; unit: string; max?: number }) {
  const [value, setValue] = useState(start)
  return (
    <QuantityField
      label="How much"
      value={value}
      onChange={setValue}
      format={(n) => amountText(n, unit)}
      unit={(n) => unitWord(n, unit)}
      {...quantitySteps(unit)}
      max={max}
      className="max-w-sm"
    />
  )
}

const meta: Meta<typeof Demo> = {
  title: "Primitives/QuantityField",
  component: Demo,
  parameters: { layout: "padded" },
  args: { start: 2, unit: "jar" },
}
export default meta

type Story = StoryObj<typeof Demo>

export const Jars: Story = {}

export const Grams: Story = { args: { start: 400, unit: "g" } }

// Whole ones above one, halves below it.
export const Nudge: Story = {
  play: async ({ canvas, userEvent }) => {
    const less = canvas.getByRole("button", { name: "Less" })
    await userEvent.click(less)
    await expect(canvas.getByRole("textbox")).toHaveValue("1")
    await userEvent.click(less)
    await expect(canvas.getByRole("textbox")).toHaveValue("0.5")
  },
}

export const Type: Story = {
  args: { max: 6 },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("textbox"))
    await userEvent.keyboard("1 1/2{Enter}")
    await expect(canvas.getByRole("textbox")).toHaveValue("1.5")
  },
}
