import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect, fn } from "storybook/test"
import { SAMPLE_PRODUCTS } from "./product-samples"
import { StockLotList, StockSummary } from "./product-stock"

const { stock } = SAMPLE_PRODUCTS.full

const meta: Meta<typeof StockSummary> = {
  title: "Primitives/ProductStock",
  component: StockSummary,
  parameters: { layout: "padded" },
  args: {
    total: stock.total,
    standardTotal: stock.standardTotal,
    useFirst: stock.useFirst,
    lotCount: stock.lots.length,
    onUse: fn(),
    onAdd: fn(),
    className: "max-w-[640px]",
  },
}
export default meta

type Story = StoryObj<typeof StockSummary>

export const Default: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Use some" }))
    await expect(args.onUse).toHaveBeenCalledOnce()
    await userEvent.click(canvas.getByRole("button", { name: "Add stock" }))
    await expect(args.onAdd).toHaveBeenCalledOnce()
  },
}

export const WithLots: Story = {
  args: { children: <StockLotList lots={stock.lots} onMarkOpened={fn()} /> },
}

// Used up: nothing to use, so adding is the one action.
export const NoneLeft: Story = {
  args: { total: null, useFirst: null, lotCount: 0, hadStock: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("None left")).toBeVisible()
    await expect(canvas.queryByRole("button", { name: "Use some" })).toBeNull()
  },
}

export const NeverStocked: Story = {
  args: { total: null, useFirst: null, lotCount: 0 },
}

const markOpened = fn()

// Only unopened lots can be marked opened.
export const Lots: Story = {
  render: () => (
    <StockLotList lots={stock.lots} onMarkOpened={markOpened} className="max-w-[480px]" />
  ),
  play: async ({ canvas, userEvent }) => {
    markOpened.mockClear()
    await expect(canvas.getAllByRole("button")).toHaveLength(2)
    await userEvent.click(canvas.getByRole("button", { name: "Mark 1 jar in Freezer opened" }))
    await expect(markOpened).toHaveBeenCalledWith(expect.objectContaining({ id: "l2" }))
  },
}

// Expired, due today, no date, no location.
export const LotDates: Story = {
  render: () => (
    <StockLotList
      className="max-w-[480px]"
      lots={[
        { id: "a", amount: "1 tub", location: "Fridge", expires: { date: "Dec 24", daysLeft: -3 } },
        { id: "b", amount: "2 tubs", location: "Fridge", expires: { date: "Dec 27", daysLeft: 0 } },
        { id: "c", amount: "1 tub" },
      ]}
    />
  ),
}
