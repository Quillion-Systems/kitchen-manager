import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { type ShoppingItem, ShoppingList } from "./shopping-list"

const AISLES = ["Produce", "Dairy & eggs", "Bakery", "Pantry"]

const ITEMS: ShoppingItem[] = [
  { id: "limes", name: "Limes", qty: "4", aisle: "Produce", checked: false },
  {
    id: "coriander",
    name: "Coriander",
    qty: "1 bunch",
    aisle: "Produce",
    tag: { label: "For: Thai green curry", tone: "soft" },
    checked: false,
  },
  { id: "spinach", name: "Baby spinach", qty: "200 g", aisle: "Produce", checked: true },
  {
    id: "yogurt",
    name: "Greek yogurt",
    qty: "500 g",
    aisle: "Dairy & eggs",
    tag: { label: "Low stock", tone: "warning" },
    checked: false,
  },
  {
    id: "eggs",
    name: "Free-range eggs",
    qty: "12",
    aisle: "Dairy & eggs",
    tag: { label: "Out", tone: "danger" },
    checked: false,
  },
  { id: "sourdough", name: "Sourdough loaf", qty: "1", aisle: "Bakery", checked: true },
  {
    id: "coconut",
    name: "Coconut milk",
    qty: "2 × 400 ml",
    aisle: "Pantry",
    tag: { label: "For: Thai green curry", tone: "soft" },
    checked: false,
  },
  { id: "foil", name: "Foil", checked: false },
]

// Interactive wrapper: the component is controlled, so stories keep the list
// in local state to make ticking, adding, removing and clearing work.
function Interactive({ initial }: { initial: ShoppingItem[] }) {
  const [items, setItems] = useState(initial)
  return (
    <ShoppingList
      className="max-w-[480px]"
      items={items}
      aisleOrder={AISLES}
      onToggle={(id, checked) =>
        setItems((prev) => prev.map((item) => (item.id === id ? { ...item, checked } : item)))
      }
      onRemove={(id) => setItems((prev) => prev.filter((item) => item.id !== id))}
      onAdd={(name) =>
        setItems((prev) => [...prev, { id: crypto.randomUUID(), name, checked: false }])
      }
      onClearChecked={() => setItems((prev) => prev.filter((item) => !item.checked))}
    />
  )
}

const meta: Meta<typeof ShoppingList> = {
  title: "Not used yet/ShoppingList",
  component: ShoppingList,
  parameters: { layout: "padded" },
}
export default meta

type Story = StoryObj<typeof ShoppingList>

export const Default: Story = { render: () => <Interactive initial={ITEMS} /> }

export const AllBought: Story = {
  render: () => <Interactive initial={ITEMS.map((item) => ({ ...item, checked: true }))} />,
}

export const Empty: Story = { render: () => <Interactive initial={[]} /> }

// No callbacks: a read-only snapshot (e.g. a shared list preview).
export const ReadOnly: Story = {
  args: { items: ITEMS, aisleOrder: AISLES, className: "max-w-[480px]" },
}
