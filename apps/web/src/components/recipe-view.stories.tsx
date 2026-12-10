import type { Meta, StoryObj } from "@storybook/react-vite"
import { Button } from "./button"
import { RecipeView, type RecipeViewData } from "./recipe-view"

const GREEN_CURRY: RecipeViewData = {
  title: "Thai green curry",
  description:
    "A fragrant, creamy weeknight curry with crisp vegetables. Swap the chicken for tofu to keep it vegetarian.",
  prepMinutes: 15,
  cookMinutes: 25,
  servings: 4,
  tags: ["Dinner", "Gluten-free", "Spicy"],
  ingredients: [
    { id: "paste", name: "Green curry paste", quantity: 3, unit: "tbsp", stock: "in-stock" },
    { id: "coconut", name: "Coconut milk", quantity: 800, unit: "ml", stock: "low" },
    {
      id: "chicken",
      name: "Chicken thighs",
      quantity: 500,
      unit: "g",
      note: "sliced",
      stock: "in-stock",
    },
    { id: "aubergine", name: "Thai aubergine", quantity: 1, note: "cut into wedges", stock: "out" },
    { id: "beans", name: "Green beans", quantity: 150, unit: "g", note: "trimmed" },
    { id: "fish", name: "Fish sauce", quantity: 1.5, unit: "tbsp" },
    { id: "basil", name: "Thai basil", note: "a handful, to finish", stock: "out" },
    { id: "lime", name: "Lime", quantity: 1, note: "juiced" },
  ],
  steps: [
    {
      id: "1",
      text: "Heat a splash of the thick coconut cream in a wide pan and fry the curry paste for 1–2 minutes until fragrant.",
    },
    {
      id: "2",
      text: "Add the chicken and stir to coat. Cook for 3 minutes, then pour in the rest of the coconut milk with 200 ml water.",
    },
    {
      id: "3",
      text: "Simmer gently for 10 minutes. Add the aubergine and green beans and cook for another 8 minutes until just tender.",
    },
    {
      id: "4",
      text: "Season with the fish sauce and lime juice. Tear in the basil and serve over steamed rice.",
    },
  ],
  notes: "Keeps in the fridge for 3 days; the flavour improves overnight.",
}

const meta: Meta<typeof RecipeView> = {
  title: "Primitives/RecipeView",
  component: RecipeView,
  parameters: { layout: "padded" },
  args: { recipe: GREEN_CURRY },
}
export default meta

type Story = StoryObj<typeof RecipeView>

// Resize the viewport: one column on phones, ingredients beside the method
// from the lg breakpoint.
export const Default: Story = {
  args: {
    actions: (
      <>
        <Button variant="secondary" size="sm">
          Add to shopping list
        </Button>
        <Button variant="ghost" size="sm">
          Edit
        </Button>
      </>
    ),
  },
}

export const WithImage: Story = {
  args: { recipe: { ...GREEN_CURRY, imageUrl: "https://picsum.photos/seed/curry/1200/600" } },
}

// No times, tags, notes or pantry status: only what's always present.
export const Minimal: Story = {
  args: {
    recipe: {
      title: "Buttered toast",
      servings: 1,
      ingredients: [
        { id: "bread", name: "Sourdough", quantity: 2, unit: "slices" },
        { id: "butter", name: "Butter", note: "to taste" },
      ],
      steps: [{ id: "1", text: "Toast the bread, then butter it while hot." }],
    },
  },
}

export const Empty: Story = {
  args: { recipe: { title: "Work in progress", servings: 2, ingredients: [], steps: [] } },
}
