import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { MobileTopBar, SiteHeader } from "./site-header"

const LINKS = [
  { key: "pantry", label: "Pantry" },
  { key: "recipes", label: "Recipes" },
  { key: "meal-planner", label: "Meal planner" },
  { key: "mobile-app", label: "Mobile sync" },
]

const meta: Meta<typeof SiteHeader> = {
  title: "Layouts/SiteHeader",
  component: SiteHeader,
}

export default meta
type Story = StoryObj<typeof SiteHeader>

export const WebPillHeader: Story = {
  render: () => {
    const [active, setActive] = useState("recipes")
    return (
      <div className="rounded-3xl border border-border bg-surface p-4 sm:p-6">
        <SiteHeader links={LINKS} activeKey={active} onSelect={setActive} />
      </div>
    )
  },
}

export const MobileTopBars: Story = {
  render: () => (
    <div className="flex max-w-sm flex-col gap-3 rounded-3xl border border-border bg-surface p-5">
      <MobileTopBar variant="brand" userInitials="MC" />
      <MobileTopBar variant="detail" title="Thai green curry" />
    </div>
  ),
}
