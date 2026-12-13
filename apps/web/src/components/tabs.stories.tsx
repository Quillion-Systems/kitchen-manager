import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { Tabs } from "./tabs"

const RECIPE_TABS = [
  { value: "ingredients", label: "Ingredients" },
  { value: "directions", label: "Directions" },
  { value: "nutrition", label: "Nutrition" },
  { value: "notes", label: "Notes" },
]

const MOBILE_APP_TABS = [
  { value: "home", label: "Home" },
  { value: "pantry", label: "Pantry" },
  { value: "recipes", label: "Recipes" },
  { value: "plan", label: "Plan" },
]

const meta: Meta<typeof Tabs> = {
  title: "Primitives/Tabs",
  component: Tabs,
}

export default meta
type Story = StoryObj<typeof Tabs>

export const RecipeSectionTabs: Story = {
  render: () => {
    const [tab, setTab] = useState("ingredients")
    return <Tabs options={RECIPE_TABS} value={tab} onValueChange={setTab} variant="underline" />
  },
}

export const MobileTabBars: Story = {
  render: () => {
    const [tab, setTab] = useState("pantry")
    return (
      <div className="flex flex-col gap-4">
        <Tabs options={MOBILE_APP_TABS} value={tab} onValueChange={setTab} variant="mobile-dark" />
        <Tabs options={MOBILE_APP_TABS} value={tab} onValueChange={setTab} variant="mobile-light" />
      </div>
    )
  },
}
