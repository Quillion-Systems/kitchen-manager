import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { expect, screen, waitFor, within } from "storybook/test"
import { Button } from "./button"
import { DateField } from "./date-field"
import { Sheet } from "./sheet"
import { TagSelect } from "./tag-select"

// Choices with more to show than fits a field open as a step of the sheet the
// field is in, with a way back, rather than on top of it.
function Demo() {
  const [open, setOpen] = useState(true)
  const [date, setDate] = useState<string | null>(null)
  const [tags, setTags] = useState<string[]>(["Dairy"])
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open</Button>
      <Sheet open={open} title="Edit butter" onClose={() => setOpen(false)}>
        <DateField
          label="Best before (optional)"
          title="Best before"
          today="2026-12-30"
          value={date}
          onChange={setDate}
        />
        <TagSelect
          label="Tags (optional)"
          value={tags}
          onChange={setTags}
          options={["Baking", "Dairy", "Fruit"]}
        />
      </Sheet>
    </>
  )
}

const meta: Meta<typeof Demo> = {
  title: "Primitives/DateField and TagSelect",
  component: Demo,
  parameters: { layout: "padded" },
}
export default meta

type Story = StoryObj<typeof Demo>

export const Default: Story = {}

export const PickADate: Story = {
  play: async ({ userEvent }) => {
    const sheet = within(await screen.findByRole("dialog"))
    await userEvent.click(sheet.getByLabelText("Best before (optional)"))
    await userEvent.click(await sheet.findByRole("button", { name: "Month after" }))
    await userEvent.click(await sheet.findByRole("button", { name: /January 17/ }))
    await waitFor(() => expect(sheet.getByLabelText("Best before (optional)")).toBeVisible())
    await expect(sheet.getByText(/Jan 17/)).toBeVisible()
  },
}
