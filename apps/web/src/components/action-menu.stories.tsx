import type { Meta, StoryObj } from "@storybook/react-vite"
import { ActionMenu } from "./action-menu"

const meta: Meta<typeof ActionMenu> = {
  title: "Primitives/ActionMenu",
  component: ActionMenu,
  parameters: { layout: "centered" },
  // The menu panel appears below the trigger — give room so the open stories
  // have somewhere to render without clipping.
  decorators: [
    (Story) => (
      <div className="pb-80">
        <Story />
      </div>
    ),
  ],
  args: {
    label: "More actions",
    items: [
      { label: "Add to shopping list", onSelect: () => {} },
      { label: "Move to freezer", onSelect: () => {} },
    ],
  },
}
export default meta

type Story = StoryObj<typeof ActionMenu>

export const Default: Story = {}

// Matches the design file's overflow menu: two actions, a divider, then a
// destructive "Remove from pantry" in salmon.
export const WithDividerAndDestructive: Story = {
  args: {
    items: [
      { label: "Add to shopping list", onSelect: () => {} },
      { label: "Move to freezer", onSelect: () => {} },
      { type: "divider" },
      { label: "Remove from pantry", onSelect: () => {}, destructive: true },
    ],
  },
}

export const WithDisabledItem: Story = {
  args: {
    items: [
      { label: "Add to shopping list", onSelect: () => {} },
      { label: "Edit (coming soon)", onSelect: () => {}, disabled: true },
      { type: "divider" },
      { label: "Delete", onSelect: () => {}, destructive: true },
    ],
  },
}
