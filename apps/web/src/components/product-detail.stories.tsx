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
  onEditLot: fn(),
  onAddToList: fn(),
  onDelete: fn(),
}

// One product in each state it can be in, the way Pantry shows it: as wide as
// its Drawer on desktop, then as wide as a phone.
const meta: Meta<typeof ProductDetail> = {
  title: "Layouts/ProductDetail",
  component: ProductDetail,
  parameters: { layout: "padded" },
  args: { ...actions, showImage: true, className: "max-w-[472px]" },
}
export default meta

type Story = StoryObj<typeof ProductDetail>

export const Everything: Story = {
  args: { product: SAMPLE_PRODUCTS.full },
  play: async ({ args, canvas, userEvent }) => {
    await expect(canvas.getByRole("list", { name: "Lots" })).toBeVisible()
    await userEvent.click(canvas.getByRole("button", { name: "Add to shopping list" }))
    await expect(args.onAddToList).toHaveBeenCalledOnce()
    await userEvent.click(canvas.getByRole("tab", { name: "Meals" }))
    await expect(canvas.getByText("Homemade bolognese")).toBeVisible()
    await userEvent.click(canvas.getByRole("tab", { name: "Facts" }))
    await expect(canvas.getByText("Calories")).toBeVisible()
    await expect(canvas.getByRole("list", { name: "Units and conversions" })).toBeVisible()
    await userEvent.click(canvas.getByRole("tab", { name: "Stock" }))
  },
}

export const OnYourList: Story = { args: { product: SAMPLE_PRODUCTS.full, onList: true } }

// Pictures can be turned off in settings.
export const NoImages: Story = { args: { product: SAMPLE_PRODUCTS.full, showImage: false } }

export const NoStock: Story = { args: { product: SAMPLE_PRODUCTS.noStock } }

export const NoNutrition: Story = {
  args: { product: SAMPLE_PRODUCTS.noNutrition },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("tab", { name: "Facts" }))
    await userEvent.click(canvas.getByRole("button", { name: "Add nutrition" }))
    await expect(args.onEdit).toHaveBeenCalledOnce()
  },
}

// Non-food has no nutrition, recipes or meal plan.
export const NonFood: Story = {
  args: { product: SAMPLE_PRODUCTS.nonFood },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("tab")).toHaveLength(3)
  },
}

export const NameOnly: Story = { args: { product: SAMPLE_PRODUCTS.nameOnly } }

export const LongNameManyTags: Story = { args: { product: SAMPLE_PRODUCTS.longName } }

const phone = { className: "max-w-[358px]" }

export const Phone: Story = { args: { ...phone, product: SAMPLE_PRODUCTS.full } }

export const PhoneNoStock: Story = { args: { ...phone, product: SAMPLE_PRODUCTS.noStock } }

export const PhoneNonFood: Story = { args: { ...phone, product: SAMPLE_PRODUCTS.nonFood } }

export const PhoneNameOnly: Story = { args: { ...phone, product: SAMPLE_PRODUCTS.nameOnly } }

export const PhoneLongName: Story = { args: { ...phone, product: SAMPLE_PRODUCTS.longName } }
