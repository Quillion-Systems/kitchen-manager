import type { Meta, StoryObj } from "@storybook/react-vite"
import { EmptyState } from "./empty-state"

const meta: Meta<typeof EmptyState> = {
  title: "Primitives/EmptyState",
  component: EmptyState,
  parameters: { layout: "padded" },
  decorators: [
    (Story) => (
      <div className="max-w-[480px]">
        <Story />
      </div>
    ),
  ],
  args: { children: "No ingredients listed." },
}
export default meta

type Story = StoryObj<typeof EmptyState>

export const Default: Story = {}
