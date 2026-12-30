import { type MealSlotRow, moveItem } from "@kitchen-manager/powersync"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { expect } from "storybook/test"
import { SAMPLE_SLOTS } from "./meal-plan-samples"
import { MealSlotSettings } from "./meal-slot-settings"

function Interactive({ initial, shared }: { initial: MealSlotRow[]; shared: boolean }) {
  const [slots, setSlots] = useState(initial)
  return (
    <MealSlotSettings
      slots={slots}
      sharedHousehold={shared}
      onRename={(slot, name) => setSlots(slots.map((s) => (s.id === slot.id ? { ...s, name } : s)))}
      onMove={(all, index, delta) => setSlots(moveItem(all, index, delta))}
      onAdd={(name) => setSlots([...slots, { id: name, name, position: slots.length }])}
      onRemove={(slot) => setSlots(slots.filter((s) => s.id !== slot.id))}
    />
  )
}

const meta: Meta<typeof Interactive> = {
  title: "Layouts/MealSlotSettings",
  component: Interactive,
  parameters: { layout: "padded" },
  args: { initial: SAMPLE_SLOTS, shared: true },
}
export default meta

type Story = StoryObj<typeof Interactive>

export const Default: Story = {}

export const NoSlots: Story = { args: { initial: [], shared: false } }

export const Phone: Story = {
  render: (args) => (
    <div className="max-w-[358px]">
      <Interactive {...args} />
    </div>
  ),
}

export const EditSlots: Story = {
  play: async ({ canvas, userEvent, step }) => {
    const names = () =>
      canvas
        .getAllByRole("textbox", { name: /^Name of/ })
        .map((el) => (el as HTMLInputElement).value)

    await step("Reorder", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Move Lunch up" }))
      await expect(names()).toEqual(["Lunch", "Breakfast", "Dinner", "Snack"])
    })
    await step("Rename", async () => {
      const lunch = canvas.getByRole("textbox", { name: "Name of Lunch" })
      await userEvent.clear(lunch)
      await userEvent.type(lunch, "Brunch{Enter}")
      await expect(canvas.getByRole("button", { name: "Remove Brunch" })).toBeVisible()
    })
    await step("Refuse a name that's taken", async () => {
      await userEvent.type(canvas.getByLabelText("New slot"), "dinner")
      await expect(canvas.getByRole("alert")).toBeVisible()
      await expect(canvas.getByRole("button", { name: "Add slot" })).toBeDisabled()
      await userEvent.clear(canvas.getByLabelText("New slot"))
    })
    await step("Add", async () => {
      await userEvent.type(canvas.getByLabelText("New slot"), "Packed lunch{Enter}")
      await expect(names()).toEqual(["Brunch", "Breakfast", "Dinner", "Snack", "Packed lunch"])
    })
    await step("Remove", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Remove Snack" }))
      await expect(names()).not.toContain("Snack")
    })
  },
}
