import type { Meta, StoryObj } from "@storybook/react-vite"
import { CalendarDays, ChefHat, House, Package, Refrigerator } from "lucide-react"
import { useState } from "react"
import { expect, fn } from "storybook/test"
import { AppNav, type AppNavItem } from "./app-nav"
import { ProductDetail, type ProductDetailData } from "./product-detail"
import { ProductList, type ProductListItem } from "./product-list"
import { SAMPLE_LIST, SAMPLE_LONG_LIST, SAMPLE_PRODUCTS } from "./product-samples"
import { ProductsLayout } from "./products-layout"
import { Toast } from "./toast"

const NAV_ITEMS: ReadonlyArray<AppNavItem> = [
  { key: "home", label: "Home", tabIcon: House },
  { key: "inventory", label: "Pantry", tabIcon: Refrigerator },
  { key: "products", label: "Products", tabIcon: Package },
  { key: "recipes", label: "Recipes", tabIcon: ChefHat },
  { key: "meal-plan", label: "Meal plan", tabIcon: CalendarDays },
]

// The whole page. Resize the canvas: list and product sit side by side from
// 1024px, one at a time below that, and search stays in view at the top on phones.
type PageProps = {
  showImages: boolean
  products: ReadonlyArray<ProductListItem & { detail?: ProductDetailData }>
  initial?: string
}

function Page({ showImages, products: initialProducts, initial }: PageProps) {
  const [products, setProducts] = useState(initialProducts)
  const [id, setId] = useState<string | null>(initial ?? null)
  const [added, setAdded] = useState<ProductListItem | null>(null)
  const open = products.find((product) => product.id === id)

  function add(name: string) {
    const product = { id: `new-${products.length}`, name, addedAt: new Date().toISOString() }
    setProducts([...products, product])
    setAdded(product)
  }

  return (
    <AppNav
      items={NAV_ITEMS}
      activeKey="products"
      user={{ email: "maya@example.com", name: "Maya" }}
    >
      <ProductsLayout
        productName={open?.name}
        onBack={() => setId(null)}
        toast={
          added ? (
            <Toast
              message={`Added ${added.name}`}
              action={{
                label: "Fill in details",
                onPress: () => {
                  setId(added.id)
                  setAdded(null)
                },
              }}
            />
          ) : null
        }
        list={
          <ProductList
            products={products}
            selectedId={id}
            showImages={showImages}
            onSelect={(product) => setId(product.id)}
            onShowAll={() => setId(null)}
            onAdd={add}
            onScan={fn()}
          />
        }
      >
        {open ? (
          // Keyed so each product starts on its first tab.
          <ProductDetail
            key={open.id}
            product={open.detail ?? { ...SAMPLE_PRODUCTS.nameOnly, name: open.name }}
            showImage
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
    </AppNav>
  )
}

const meta: Meta<typeof Page> = {
  title: "Layouts/ProductsLayout",
  component: Page,
  parameters: { layout: "fullscreen" },
  args: { products: SAMPLE_LIST, showImages: true },
}
export default meta

type Story = StoryObj<typeof Page>

export const ListWithImages: Story = {}

export const ListWithoutImages: Story = { args: { showImages: false } }

export const ProductOpen: Story = { args: { initial: "bolognese" } }

export const ProductOpenWithoutImages: Story = {
  args: { initial: "bolognese", showImages: false },
}

export const FirstRun: Story = { args: { products: [] } }

export const LongList: Story = { args: { products: SAMPLE_LONG_LIST } }

// Works at either width. The search survives opening a product and coming back.
export const OpenAndGoBack: Story = {
  play: async ({ canvas, userEvent }) => {
    const box = () =>
      canvas.getAllByRole("searchbox").find((el) => el.checkVisibility()) as HTMLElement
    await userEvent.type(box(), "pasta")
    await userEvent.click(canvas.getByRole("button", { name: /Penne/ }))
    await expect(canvas.getByRole("heading", { level: 1, name: "Penne" })).toBeVisible()
    await userEvent.click(
      canvas.queryByRole("button", { name: "Full list" }) ??
        canvas.getByRole("button", { name: "Products" }),
    )
    await expect(canvas.queryByRole("heading", { level: 1, name: "Penne" })).toBeNull()
    await expect(box()).toHaveValue("pasta")
  },
}

export const AddThenFillIn: Story = {
  play: async ({ canvas, userEvent }) => {
    const box = canvas.getAllByRole("searchbox").find((el) => el.checkVisibility()) as HTMLElement
    await userEvent.type(box, "Capers{Enter}")
    await userEvent.click(await canvas.findByRole("button", { name: "Fill in details" }))
    await expect(canvas.getByRole("heading", { level: 1, name: "Capers" })).toBeVisible()
  },
}
