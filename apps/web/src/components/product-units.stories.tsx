import type { Meta, StoryObj } from "@storybook/react-vite"
import { SAMPLE_PRODUCTS } from "./product-samples"
import { ProductUnits } from "./product-units"

const meta: Meta<typeof ProductUnits> = {
  title: "Primitives/ProductUnits",
  component: ProductUnits,
  parameters: { layout: "padded" },
  args: { conversions: SAMPLE_PRODUCTS.full.conversions, className: "max-w-[480px]" },
}
export default meta

type Story = StoryObj<typeof ProductUnits>

export const Default: Story = {}

export const Empty: Story = { args: { conversions: [] } }
