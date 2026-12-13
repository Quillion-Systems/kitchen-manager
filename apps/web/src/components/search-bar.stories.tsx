import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { SearchBar } from "./search-bar"

const meta: Meta<typeof SearchBar> = {
  title: "Primitives/SearchBar",
  component: SearchBar,
}

export default meta
type Story = StoryObj<typeof SearchBar>

export const LightAndDark: Story = {
  render: () => {
    const [q, setQ] = useState("")
    return (
      <div className="flex max-w-md flex-col gap-4 rounded-3xl border border-border bg-surface p-6">
        <SearchBar
          value={q}
          onValueChange={setQ}
          placeholder="Search pantry, recipes, or ingredients"
          actionLabel="Search"
        />
        <SearchBar tone="dark" placeholder="Filter saved recipes…" />
      </div>
    )
  },
}
