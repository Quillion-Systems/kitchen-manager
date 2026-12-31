import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { CollectionCard, PantryQuickAddList, PlannedMealCard } from "./collection-card"

const EXPIRING_ITEMS = [
  {
    id: "1",
    name: "Baby spinach",
    note: "Fridge · Crisper drawer · Use within 2 days",
    quantity: "120 g left",
  },
  {
    id: "2",
    name: "Coconut milk",
    note: "Dry pantry · Opened yesterday",
    quantity: "200 ml left",
  },
  {
    id: "3",
    name: "Extra-firm tofu",
    note: "Fridge · Top shelf · Best by Friday",
    quantity: "1 block",
  },
]

const meta: Meta<typeof CollectionCard> = {
  title: "Not used yet/CollectionCard",
  component: CollectionCard,
}

export default meta
type Story = StoryObj<typeof CollectionCard>

export const CookbookAndMealPlanCards: Story = {
  render: () => {
    const [pinned, setPinned] = useState(true)
    const [tag, setTag] = useState("one-pot")
    const [queued, setQueued] = useState<Record<string, boolean>>({ "1": true })

    return (
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <CollectionCard
          title="Weeknight 30-Min"
          subtitle="14 saved recipes · 4 servings default"
          pinned={pinned}
          onTogglePinned={() => setPinned((s) => !s)}
          selectedTag={tag}
          onSelectTag={setTag}
          tags={[
            { value: "quick", label: "Under 30m" },
            { value: "one-pot", label: "One-pot" },
            { value: "veg", label: "Vegetarian" },
          ]}
        />
        <PantryQuickAddList
          items={EXPIRING_ITEMS.map((item) => ({ ...item, added: !!queued[item.id] }))}
          onToggleItem={(id) => setQueued((prev) => ({ ...prev, [id]: !prev[id] }))}
        />
        <PlannedMealCard
          title="Thai green vegetable curry"
          prepTime="15 min"
          cookTime="25 min"
          pantryMatch="8 / 8"
        />
      </div>
    )
  },
}
