import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect, fn } from "storybook/test"
import { ProductDetail } from "./product-detail"
import { SAMPLE_PRODUCTS } from "./product-samples"

const actions = {
  onUse: fn(),
  onAddStock: fn(),
  onMarkOpened: fn(),
  onViewHistory: fn(),
  onOpenRecipe: fn(),
  onOpenPlanEntry: fn(),
  onEdit: fn(),
  onEditUnits: fn(),
  onDelete: fn(),
}

// One product in each state it can be in. These use the wide layout; the
// `Phone` stories below show the compact one.
const meta: Meta<typeof ProductDetail> = {
  title: "Layouts/ProductDetail",
  component: ProductDetail,
  parameters: { layout: "padded" },
  args: { ...actions, layout: "wide", className: "max-w-[760px]" },
}
export default meta

type Story = StoryObj<typeof ProductDetail>

export const Everything: Story = {
  args: { product: SAMPLE_PRODUCTS.full },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("tab", { name: "Recipes" }))
    await expect(canvas.getByText("Stuffed peppers")).toBeVisible()
    await userEvent.click(canvas.getByRole("tab", { name: "Nutrition" }))
    await expect(canvas.getByText("Calories")).toBeVisible()
    await userEvent.click(canvas.getByRole("tab", { name: "Meal plan" }))
    await expect(canvas.getByText("Sunday lasagne")).toBeVisible()
  },
}

export const WithImage: Story = { args: { product: SAMPLE_PRODUCTS.full, showImage: true } }

export const NoStock: Story = { args: { product: SAMPLE_PRODUCTS.noStock } }

export const NoNutrition: Story = {
  args: { product: SAMPLE_PRODUCTS.noNutrition },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("tab", { name: "Nutrition" }))
    await userEvent.click(canvas.getByRole("button", { name: "Add nutrition" }))
    await expect(args.onEdit).toHaveBeenCalledOnce()
  },
}

// Non-food has no nutrition, recipes or meal plan.
export const NonFood: Story = {
  args: { product: SAMPLE_PRODUCTS.nonFood },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("tab")).toHaveLength(2)
  },
}

export const NameOnly: Story = { args: { product: SAMPLE_PRODUCTS.nameOnly } }

export const LongNameManyTags: Story = { args: { product: SAMPLE_PRODUCTS.longName } }

const phone = { layout: "compact", className: "max-w-[358px]" } as const

export const PhoneWithImage: Story = {
  args: { ...phone, product: SAMPLE_PRODUCTS.full, showImage: true },
}

export const Phone: Story = {
  args: { ...phone, product: SAMPLE_PRODUCTS.full },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole("list", { name: "Lots" })).toBeVisible()
    await userEvent.click(canvas.getByRole("tab", { name: "Meals" }))
    await expect(canvas.getByText("Homemade bolognese")).toBeVisible()
    await userEvent.click(canvas.getByRole("tab", { name: "Facts" }))
    await expect(canvas.getByRole("list", { name: "Units and conversions" })).toBeVisible()
    await userEvent.click(canvas.getByRole("tab", { name: "Stock" }))
  },
}

export const PhoneNoStock: Story = { args: { ...phone, product: SAMPLE_PRODUCTS.noStock } }

export const PhoneNonFood: Story = {
  args: { ...phone, product: SAMPLE_PRODUCTS.nonFood },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("tab", { name: "Meals" })).toBeNull()
  },
}

export const PhoneNameOnly: Story = { args: { ...phone, product: SAMPLE_PRODUCTS.nameOnly } }

export const PhoneLongName: Story = { args: { ...phone, product: SAMPLE_PRODUCTS.longName } }
