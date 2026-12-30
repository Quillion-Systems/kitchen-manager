import type { Meta, StoryObj } from "@storybook/react-vite"
import { Textarea, TextareaField } from "./textarea"

const meta: Meta<typeof Textarea> = {
  title: "Not used yet/Textarea",
  component: Textarea,
  args: {
    placeholder: "Substitutions, storage tips, or what to serve alongside…",
    invalid: false,
    disabled: false,
  },
}

export default meta
type Story = StoryObj<typeof Textarea>

export const Playground: Story = {
  render: (args) => (
    <div className="max-w-md">
      <Textarea {...args} />
    </div>
  ),
}

export const RecipeCooksNotes: Story = {
  render: () => (
    <div className="max-w-md">
      <TextareaField
        label="Cook’s notes"
        hint="Saved with this recipe across your household’s devices."
        placeholder="Substitutions, storage tips, or what to serve alongside…"
      />
    </div>
  ),
}

export const InvalidAndDisabled: Story = {
  render: () => (
    <div className="flex max-w-md flex-col gap-4">
      <TextareaField
        label="Paste ingredients to import"
        error="Couldn’t parse line 2 — include an ingredient name after the amount."
        defaultValue={"200 g coconut milk\n2 tbsp"}
      />
      <TextareaField
        label="Original clipped source note"
        disabled
        defaultValue="Imported from NYT Cooking · 4 servings."
      />
    </div>
  ),
}
