import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect, fn } from "storybook/test"
import { TableHeader } from "./table-header"

const meta: Meta<typeof TableHeader> = {
  title: "Primitives/TableHeader",
  component: TableHeader,
  parameters: { layout: "padded" },
  args: {
    columns: [
      { label: "Product", sortKey: "name" },
      { label: "Tags" },
      { label: "On hand", align: "right" },
      { label: "Expires", sortKey: "expiry", align: "right" },
    ],
    sortKey: "name",
    onSort: fn(),
    className: "grid grid-cols-[2fr_1fr_1fr_1fr] gap-5 px-5",
  },
}
export default meta

type Story = StoryObj<typeof TableHeader>

export const Default: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await expect(canvas.queryByRole("button", { name: "Tags" })).toBeNull()
    await userEvent.click(canvas.getByRole("button", { name: "Expires" }))
    await expect(args.onSort).toHaveBeenCalledWith("expiry")
  },
}

export const Descending: Story = { args: { sortDir: -1 } }
