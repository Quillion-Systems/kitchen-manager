import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { expect, screen, waitFor } from "storybook/test"
import { Drawer } from "./drawer"

const ROWS = ["Butter", "Flour", "Penne"]

function Demo() {
  const [open, setOpen] = useState<string | null>(null)
  return (
    <>
      <ul data-drawer-list className="flex flex-col gap-2">
        {ROWS.map((name) => (
          <li key={name}>
            <button
              type="button"
              onClick={() => setOpen(name)}
              className="h-11 rounded-full bg-muted px-5 font-semibold text-foreground"
            >
              {name}
            </button>
          </li>
        ))}
      </ul>
      <p className="pt-6 text-muted-foreground">Somewhere else on the page</p>
      <Drawer open={!!open} label={open ?? ""} onClose={() => setOpen(null)}>
        <h1 className="text-2xl font-extrabold text-foreground">{open}</h1>
      </Drawer>
    </>
  )
}

const meta: Meta<typeof Demo> = {
  title: "Primitives/Drawer",
  component: Demo,
  parameters: { layout: "padded" },
}
export default meta

type Story = StoryObj<typeof Demo>

export const Default: Story = {}

export const SwitchAndClose: Story = {
  play: async ({ canvas, userEvent, step }) => {
    await step("Another row switches what it shows", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Butter" }))
      await expect(await screen.findByRole("dialog", { name: "Butter" })).toBeVisible()
      await userEvent.click(canvas.getByRole("button", { name: "Flour" }))
      await expect(await screen.findByRole("dialog", { name: "Flour" })).toBeVisible()
    })
    await step("Pressing anywhere else closes it", async () => {
      await userEvent.click(canvas.getByText("Somewhere else on the page"))
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    })
  },
}
