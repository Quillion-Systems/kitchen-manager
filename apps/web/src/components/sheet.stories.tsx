import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { expect, screen, waitFor, within } from "storybook/test"
import { Button } from "./button"
import { Field } from "./field"
import { Sheet } from "./sheet"

function Demo() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open</Button>
      <Sheet
        open={open}
        title="Add to Dinner"
        description="Wed, Dec 30"
        onClose={() => setOpen(false)}
      >
        <Field label="Note" />
        <Button onClick={() => setOpen(false)}>Save</Button>
      </Sheet>
    </>
  )
}

const meta: Meta<typeof Demo> = {
  title: "Primitives/Sheet",
  component: Demo,
  parameters: { layout: "padded" },
}
export default meta

type Story = StoryObj<typeof Demo>

export const Default: Story = {}

export const OpenAndClose: Story = {
  play: async ({ canvas, userEvent, step }) => {
    const trigger = canvas.getByRole("button", { name: "Open" })
    const closed = () => waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())

    await step("The close button gives focus back", async () => {
      await userEvent.click(trigger)
      await expect(await screen.findByRole("dialog", { name: "Add to Dinner" })).toBeVisible()
      await userEvent.click(
        within(screen.getByRole("dialog")).getByRole("button", { name: "Close" }),
      )
      await closed()
      await expect(trigger).toHaveFocus()
    })
    await step("Pressing the backdrop closes it, pressing inside doesn't", async () => {
      await userEvent.click(trigger)
      await userEvent.click(screen.getByText("Wed, Dec 30"))
      await expect(screen.getByRole("dialog")).toBeVisible()
      // It covers everything around the sheet.
      const outside = screen.getByRole("dialog").closest("[data-modal]")?.querySelector("button")
      await userEvent.click(outside as HTMLElement)
      await closed()
    })
  },
}
