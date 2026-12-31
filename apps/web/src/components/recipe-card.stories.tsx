import type { Meta, StoryObj } from "@storybook/react-vite"
import { MediaRow, RecipeCard } from "./recipe-card"

const meta: Meta<typeof RecipeCard> = {
  title: "Not used yet/RecipeCard",
  component: RecipeCard,
  args: {
    eyebrow: "Dinner · Weeknight",
    title: "Roasted squash & brown butter pasta",
    prepTime: "15 min",
    cookTime: "35 min",
    yieldLabel: "4 servings",
  },
}

export default meta
type Story = StoryObj<typeof RecipeCard>

export const CardAndTechniqueVideo: Story = {
  render: (args) => (
    <div className="flex max-w-sm flex-col gap-3">
      <RecipeCard {...args} />
      <MediaRow title="How to peel & cube butternut squash" subtitle="Technique clip · 2:15" />
    </div>
  ),
}
