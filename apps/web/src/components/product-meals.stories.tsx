import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect, fn } from "storybook/test"
import { ProductMealPlan, ProductRecipes } from "./product-meals"
import { SAMPLE_PRODUCTS } from "./product-samples"

const { recipes, mealPlan } = SAMPLE_PRODUCTS.full

const meta: Meta<typeof ProductRecipes> = {
  title: "Primitives/ProductMeals",
  component: ProductRecipes,
  parameters: { layout: "padded" },
  args: { ...recipes, onOpen: fn(), className: "max-w-[480px]" },
}
export default meta

type Story = StoryObj<typeof ProductRecipes>

export const Recipes: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: /Homemade bolognese/ }))
    await expect(args.onOpen).toHaveBeenCalledWith(expect.objectContaining({ id: "r4" }))
  },
}

export const NoRecipes: Story = { args: { uses: [], makes: [] } }

const openEntry = fn()

export const MealPlan: Story = {
  render: () => <ProductMealPlan entries={mealPlan} onOpen={openEntry} className="max-w-[480px]" />,
  play: async ({ canvas, userEvent }) => {
    openEntry.mockClear()
    await userEvent.click(canvas.getByRole("button", { name: /Sunday lasagne/ }))
    await expect(openEntry).toHaveBeenCalledWith(expect.objectContaining({ id: "p2" }))
  },
}

export const NotPlanned: Story = {
  render: () => <ProductMealPlan entries={[]} className="max-w-[480px]" />,
}
