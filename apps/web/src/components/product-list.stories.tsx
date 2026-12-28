import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect, fn } from "storybook/test"
import { ProductList } from "./product-list"
import { SAMPLE_LIST } from "./product-samples"

const meta: Meta<typeof ProductList> = {
  title: "Primitives/ProductList",
  component: ProductList,
  parameters: { layout: "padded" },
  args: {
    products: SAMPLE_LIST,
    selectedId: "bolognese",
    onSelect: fn(),
    className: "max-w-[320px]",
  },
}
export default meta

type Story = StoryObj<typeof ProductList>

export const Default: Story = {
  play: async ({ args, canvas, userEvent, step }) => {
    await step("search matches tags as well as names", async () => {
      await userEvent.type(canvas.getByRole("searchbox"), "pasta")
      await expect(canvas.getAllByRole("listitem")).toHaveLength(2)
    })
    await step("a row opens its product", async () => {
      await userEvent.click(canvas.getByRole("button", { name: /Penne/ }))
      await expect(args.onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: "penne" }))
    })
    await userEvent.clear(canvas.getByRole("searchbox"))
  },
}

export const NoMatches: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole("searchbox"), "saffron")
    await expect(canvas.getByText("No products match “saffron”.")).toBeVisible()
  },
}

export const Empty: Story = { args: { products: [] } }
