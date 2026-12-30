import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect } from "storybook/test"
import { NutritionFacts, ShelfLife } from "./product-facts"
import { SAMPLE_PRODUCTS } from "./product-samples"

const meta: Meta<typeof NutritionFacts> = {
  title: "Primitives/ProductFacts",
  component: NutritionFacts,
  parameters: { layout: "padded" },
  decorators: [
    (Story) => (
      <div className="max-w-[480px]">
        <Story />
      </div>
    ),
  ],
}
export default meta

type Story = StoryObj<typeof NutritionFacts>

const { nutrition } = SAMPLE_PRODUCTS.full

export const Nutrition: Story = {
  args: { nutrition: nutrition ?? undefined },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText("Per serving (125 g)")).toBeVisible()
    await userEvent.click(canvas.getByText("100 g"))
    await expect(canvas.getByText("Per 100 g")).toBeVisible()
  },
}

// Amounts stored "per 1 egg": the toggle switches between one egg's worth and
// the serving size (here 2 eggs).
export const PerUnit: Story = {
  args: {
    nutrition: {
      basis: "unit",
      unitName: "egg",
      servingSize: 2,
      caloriesKcal: 72,
      proteinG: 6.3,
      carbsG: 0.4,
      fatG: 4.8,
      saturatedFatG: 1.6,
      sodiumMg: 71,
    },
  },
}

// No serving size: only the base amounts are shown, with no toggle.
export const NoServingSize: Story = {
  args: {
    nutrition: { basis: "ml", caloriesKcal: 61, proteinG: 3.2, carbsG: 4.8, fatG: 3.3 },
  },
}

export const HowLongItLasts: Story = {
  render: () => <ShelfLife days={365} openedDays={5} />,
}
