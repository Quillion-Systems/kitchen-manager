import type { Meta, StoryObj } from "@storybook/react-vite"
import { Button } from "./button"
import { ProductView } from "./product-view"

const meta: Meta<typeof ProductView> = {
  title: "Primitives/ProductView",
  component: ProductView,
  parameters: { layout: "padded" },
  args: { className: "max-w-[480px]" },
}
export default meta

type Story = StoryObj<typeof ProductView>

export const Default: Story = {
  args: {
    product: {
      name: "Greek Yogurt",
      brand: "Fage",
      barcode: "5201054000155",
      shelfLifeDays: 21,
      openedShelfLifeDays: 5,
      nutrition: {
        basis: "g",
        servingSize: 170,
        caloriesKcal: 97,
        proteinG: 9,
        carbsG: 4,
        sugarG: 4,
        fatG: 5,
        saturatedFatG: 3.4,
        sodiumMg: 36,
      },
    },
    actions: (
      <Button variant="ghost" size="sm">
        Edit
      </Button>
    ),
  },
}

// Amounts stored "per 1 egg": the toggle switches between one egg's worth and
// the serving size (here 2 eggs).
export const PerUnit: Story = {
  args: {
    product: {
      name: "Free-range eggs",
      shelfLifeDays: 28,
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
  },
}

// No serving size: only the base amounts are shown, with no toggle.
export const NoServingSize: Story = {
  args: {
    product: {
      name: "Whole milk",
      brand: "Organic Valley",
      nutrition: { basis: "ml", caloriesKcal: 61, proteinG: 3.2, carbsG: 4.8, fatG: 3.3 },
    },
  },
}

export const NoNutrition: Story = { args: { product: { name: "Mystery jar" } } }

export const NonFood: Story = {
  args: { product: { name: "Dish soap", brand: "Method", isNonFood: true } },
}
