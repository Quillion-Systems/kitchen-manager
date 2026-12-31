import type { Meta, StoryObj } from "@storybook/react-vite"
import { FormWizard } from "./form-wizard"

const STORAGE_ZONES = [
  { id: "fridge", label: "Fridge & crisper", note: "Dairy, eggs & fresh produce" },
  { id: "pantry", label: "Dry pantry", note: "Grains, cans, oils & baking" },
  { id: "freezer", label: "Freezer", note: "Frozen veg, bread & batch meals" },
]

const GROCERY_ITEMS = [
  { id: "milk", name: "Oat milk", qty: 2, unit: "cartons" },
  { id: "eggs", name: "Free-range eggs", qty: 12, unit: "pcs" },
  { id: "spinach", name: "Baby spinach", qty: 1, unit: "bag" },
]

const meta: Meta<typeof FormWizard> = {
  title: "Not used yet/FormWizard",
  component: FormWizard,
  args: {
    locations: STORAGE_ZONES,
    initialItems: GROCERY_ITEMS,
  },
}

export default meta
type Story = StoryObj<typeof FormWizard>

export const LogGroceriesWizard: Story = {}

export const StepTwoQuantities: Story = {
  args: {
    defaultStep: 2,
  },
}

export const CompletedScreen: Story = {
  args: {
    defaultCompleted: true,
  },
}
