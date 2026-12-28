import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect, fn } from "storybook/test"
import { ProductHistory } from "./product-history"
import { SAMPLE_PRODUCTS } from "./product-samples"

const meta: Meta<typeof ProductHistory> = {
  title: "Primitives/ProductHistory",
  component: ProductHistory,
  parameters: { layout: "padded" },
  args: {
    events: SAMPLE_PRODUCTS.full.history,
    onViewAll: fn(),
    className: "max-w-[480px]",
  },
}
export default meta

type Story = StoryObj<typeof ProductHistory>

// Six events, five shown: the rest are behind "View all history".
export const Default: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await expect(canvas.getAllByRole("listitem")).toHaveLength(5)
    await userEvent.click(canvas.getByRole("button", { name: "View all history" }))
    await expect(args.onViewAll).toHaveBeenCalledOnce()
  },
}

export const Empty: Story = { args: { events: [] } }
