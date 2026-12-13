import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { Dialog } from "./dialog"

const meta: Meta<typeof Dialog> = {
  title: "Primitives/Dialog",
  component: Dialog,
}

export default meta
type Story = StoryObj<typeof Dialog>

export const DeleteRecipeDialog: Story = {
  render: () => (
    <div className="max-w-md rounded-3xl bg-forest-400 p-6">
      <Dialog
        title="Delete ‘Sourdough focaccia’?"
        description="This removes the recipe and your cook’s notes from the household cookbook. Pantry items won’t be changed."
        cancelLabel="Keep recipe"
        confirmLabel="Delete recipe"
        onClose={() => {}}
      />
    </div>
  ),
}

export const MarkItemUsedUpModal: Story = {
  render: () => {
    const [afterAction, setAfterAction] = useState("restock")
    return (
      <div className="max-w-md rounded-3xl bg-forest-400 p-6">
        <Dialog
          title="Mark ‘Greek yogurt’ used up?"
          description="Choose what happens after clearing the remaining 150 g from your fridge."
          radioOptions={[
            { value: "restock", label: "Add to shopping list" },
            { value: "remove-only", label: "Just remove from pantry" },
          ]}
          selectedRadio={afterAction}
          onRadioChange={setAfterAction}
          cancelLabel="Keep in fridge"
          confirmLabel="Mark used up"
          footerLayout="touch"
        />
      </div>
    )
  },
}
