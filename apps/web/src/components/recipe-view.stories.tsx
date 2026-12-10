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

// Ingredients and steps under section headings; step numbers run on.
export const WithSections: Story = {
  args: {
    recipe: {
      title: "Lasagne",
      servings: 6,
      prepMinutes: 30,
      cookMinutes: 45,
      ingredients: [
        { id: "mince", name: "Beef mince", quantity: 500, unit: "g", section: "For the ragù" },
        { id: "passata", name: "Passata", quantity: 700, unit: "ml", section: "For the ragù" },
        { id: "butter", name: "Butter", quantity: 50, unit: "g", section: "For the béchamel" },
        { id: "milk", name: "Milk", quantity: 600, unit: "ml", section: "For the béchamel" },
        { id: "sheets", name: "Lasagne sheets", quantity: 12 },
      ],
      steps: [
        { id: "1", text: "Brown the mince.", section: "Make the ragù" },
        { id: "2", text: "Add the passata and simmer for 30 minutes.", section: "Make the ragù" },
        { id: "3", text: "Melt the butter, then whisk in the milk.", section: "Make the béchamel" },
        { id: "4", text: "Layer, then bake for 45 minutes.", section: "Assemble" },
      ],
      sourceUrl: "https://www.example.com/lasagne",
    },
  },
}

// A recipe that makes a product, with no servings: a "Makes" tile, no stepper.
export const MakesAProduct: Story = {
  args: {
    recipe: {
      title: "Pizza dough",
      servings: null,
      makes: "2 balls Pizza dough",
      prepMinutes: 15,
      ingredients: [
        { id: "flour", name: "Bread flour", quantity: 500, unit: "g", stock: "in-stock" },
        { id: "yeast", name: "Dried yeast", quantity: 7, unit: "g", stock: "out" },
        { id: "water", name: "Water", quantity: 325, unit: "ml" },
        { id: "salt", name: "Salt", quantity: 1, unit: "tsp" },
      ],
      steps: [
        { id: "1", text: "Mix everything into a shaggy dough." },
        { id: "2", text: "Knead for 10 minutes, then leave to rise for an hour." },
      ],
    },
  },
}

export const Empty: Story = {
  args: { recipe: { title: "Work in progress", servings: 2, ingredients: [], steps: [] } },
}
