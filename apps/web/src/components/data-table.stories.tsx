import type { Meta, StoryObj } from "@storybook/react-vite"
import { DataTable, type PantryStockRow } from "./data-table"

const HOME_PANTRY_ROWS: PantryStockRow[] = [
  { id: "1", name: "Free-range eggs", location: "Fridge", onHand: 4, keepAtLeast: 12, unit: "pcs" },
  { id: "2", name: "Oat milk", location: "Fridge", onHand: 1, keepAtLeast: 2, unit: "carton" },
  {
    id: "3",
    name: "Extra-virgin olive oil",
    location: "Dry pantry",
    onHand: 150,
    keepAtLeast: 500,
    unit: "ml",
  },
  {
    id: "4",
    name: "Jasmine rice",
    location: "Dry pantry",
    onHand: 1.5,
    keepAtLeast: 1,
    unit: "kg",
  },
  { id: "5", name: "Greek yogurt", location: "Fridge", onHand: 500, keepAtLeast: 500, unit: "g" },
  { id: "6", name: "Frozen peas", location: "Freezer", onHand: 1, keepAtLeast: 1, unit: "bag" },
  {
    id: "7",
    name: "Canned chickpeas",
    location: "Dry pantry",
    onHand: 2,
    keepAtLeast: 4,
    unit: "cans",
  },
]

const meta: Meta<typeof DataTable> = {
  title: "Primitives/DataTable",
  component: DataTable,
  args: {
    rows: HOME_PANTRY_ROWS,
  },
}

export default meta
type Story = StoryObj<typeof DataTable>

export const HomePantryInventory: Story = {}

export const MobileViewportCards: Story = {
  render: () => (
    <div className="max-w-sm">
      <DataTable rows={HOME_PANTRY_ROWS} view="cards" />
    </div>
  ),
}
