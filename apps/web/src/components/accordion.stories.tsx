import type { Meta, StoryObj } from "@storybook/react-vite"
import { Accordion } from "./accordion"

const METHOD_ITEMS = [
  {
    id: "prep",
    title: "Prep squash",
    meta: "15 min",
    content:
      "Peel, seed, and cube the squash. Toss on a sheet pan with olive oil, salt, and thyme.",
  },
  {
    id: "roast",
    title: "Roast in oven",
    meta: "35 min",
    content: "Roast at 220°C until golden and tender at the edges, flipping halfway through.",
  },
  {
    id: "butter",
    title: "Brown butter & sage",
    meta: "5 min",
    content:
      "Melt butter in a skillet over medium heat until nutty and foaming, then crisp the sage.",
  },
  {
    id: "serve",
    title: "Toss & serve",
    meta: "2 min",
    content:
      "Fold cooked pasta and roasted squash into the sage butter with toasted pumpkin seeds.",
  },
]

const meta: Meta<typeof Accordion> = {
  title: "Primitives/Accordion",
  component: Accordion,
  args: {
    items: METHOD_ITEMS,
  },
}

export default meta
type Story = StoryObj<typeof Accordion>

export const RecipeMethodSteps: Story = {
  render: (args) => (
    <div className="max-w-md rounded-3xl border border-border bg-surface p-6">
      <div className="mb-4 text-xs uppercase tracking-[0.06em] text-forest-700">
        Accordion · Directions
      </div>
      <Accordion {...args} />
    </div>
  ),
}
