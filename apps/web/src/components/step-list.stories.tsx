import type { Meta, StoryObj } from "@storybook/react-vite"
import { StepList } from "./step-list"

const meta: Meta<typeof StepList> = {
  title: "Primitives/StepList",
  component: StepList,
  parameters: { layout: "padded" },
  decorators: [
    (Story) => (
      <div className="max-w-[480px]">
        <Story />
      </div>
    ),
  ],
  args: {
    steps: [
      { id: "1", content: "Heat a splash of oil in a wide pan over a medium heat." },
      {
        id: "2",
        content:
          "Add the onion and cook for 8 minutes, stirring often, until soft and golden. Season with salt.",
      },
      { id: "3", content: "Stir in the tomatoes and simmer for 15 minutes." },
    ],
  },
}
export default meta

type Story = StoryObj<typeof StepList>

export const Default: Story = {}
