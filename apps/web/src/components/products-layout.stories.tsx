import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { expect, fn } from "storybook/test"
import { ProductDetail } from "./product-detail"
import { ProductList } from "./product-list"
import { SAMPLE_LIST } from "./product-samples"
import { ProductsLayout } from "./products-layout"

// Resize the canvas to see the two shapes: list and product side by side from
// 1024px, one at a time below that.
const meta: Meta<typeof ProductsLayout> = {
  title: "Layouts/ProductsLayout",
  component: ProductsLayout,
  parameters: { layout: "fullscreen" },
}
export default meta

type Story = StoryObj<typeof ProductsLayout>

function Page({ initial }: { initial: string | null }) {
  const [id, setId] = useState(initial)
  const open = SAMPLE_LIST.find((product) => product.id === id)
  return (
    <div className="min-h-screen bg-background p-4 lg:p-8">
      <ProductsLayout
        productName={open?.name}
        onBack={() => setId(null)}
        list={<ProductList products={SAMPLE_LIST} selectedId={id} onSelect={(p) => setId(p.id)} />}
      >
        {open ? (
          // Keyed so each product starts on its first tab.
          <ProductDetail
            key={open.id}
            product={open.detail}
            onUse={fn()}
            onAddStock={fn()}
            onMarkOpened={fn()}
            onViewHistory={fn()}
            onOpenRecipe={fn()}
            onOpenPlanEntry={fn()}
            onEdit={fn()}
            onEditUnits={fn()}
            onDelete={fn()}
          />
        ) : null}
      </ProductsLayout>
    </div>
  )
}

export const ProductOpen: Story = {
  render: () => <Page initial="bolognese" />,
}

export const ListOnly: Story = {
  render: () => <Page initial={null} />,
}

// Works at either width: below 1024px the back button returns to the list first.
export const SwitchProducts: Story = {
  render: () => <Page initial="bolognese" />,
  play: async ({ canvas, userEvent }) => {
    const back = canvas.queryByRole("button", { name: "Products" })
    if (back) await userEvent.click(back)
    await userEvent.click(canvas.getByRole("button", { name: /Penne/ }))
    await expect(canvas.getByRole("heading", { level: 1, name: "Penne" })).toBeVisible()
  },
}
