import type { Meta, StoryObj } from "@storybook/react-vite"
import { Alert } from "./alert"

const meta: Meta<typeof Alert> = {
  title: "Primitives/Alert",
  component: Alert,
  parameters: { layout: "centered" },
  decorators: [
    (Story) => (
      <div className="w-96">
        <Story />
      </div>
    ),
  ],
  argTypes: {
    variant: { control: "select", options: ["error", "warning", "success", "info"] },
  },
  args: {
    variant: "error",
    message: "Something went wrong. Try again.",
  },
}
export default meta

type Story = StoryObj<typeof Alert>

// One story per variant, with home pantry copy.
// biome-ignore lint/suspicious/noShadowRestrictedNames: Story names show up in the Storybook sidebar — matching the variant name beats avoiding a module-scope shadow of the global Error.
export const Error: Story = {
  args: { variant: "error", message: "Couldn’t save that item. Check the quantity and try again." },
}
export const Warning: Story = {
  args: { variant: "warning", message: "Greek yogurt expires tomorrow. Use it or freeze it." },
}
export const Info: Story = {
  args: {
    variant: "info",
    message: "Keeps in the fridge for 3 days; the flavour improves overnight.",
  },
}
export const Success: Story = {
  args: {
    variant: "success",
    message: "Pantry synced. Everyone in your household sees the update.",
  },
}

// Long message to confirm the auto-flip to top-alignment when the paragraph
// wraps.
export const LongMessage: Story = {
  args: {
    message:
      "We couldn't reach the server. Check your connection and try again — if the problem keeps happening, our status page has the latest.",
  },
}

// Drag the bottom-right corner to shrink the container live and watch the
// icon alignment flip from centered → top as the text wraps.
export const Resizable: Story = {
  parameters: { layout: "padded" },
  decorators: [
    (Story) => (
      <div
        className="resize-x overflow-auto border border-dashed border-neutral-400 p-2"
        style={{ width: 400 }}
      >
        <Story />
      </div>
    ),
  ],
  args: {
    message: "Drag the bottom-right corner to resize — alignment flips when the text wraps.",
  },
}

export const AllVariants: Story = {
  parameters: { layout: "padded" },
  decorators: [
    (Story) => (
      <div className="flex w-96 flex-col gap-3">
        <Story />
      </div>
    ),
  ],
  render: () => (
    <>
      <Alert variant="error" message="Couldn’t save that item. Check the quantity and try again." />
      <Alert variant="warning" message="Greek yogurt expires tomorrow. Use it or freeze it." />
      <Alert
        variant="success"
        message="Pantry synced. Everyone in your household sees the update."
      />
    </>
  ),
}
