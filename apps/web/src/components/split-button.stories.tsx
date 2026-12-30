import type { Meta, StoryObj } from "@storybook/react-vite"
import { ExportActionsShowcase, SplitButton } from "./split-button"

const meta: Meta<typeof SplitButton> = {
  title: "Not used yet/SplitButton",
  component: SplitButton,
}

export default meta
type Story = StoryObj<typeof SplitButton>

export const SplitExportButton: Story = {
  render: (args) => (
    <div className="min-h-56 p-2">
      <SplitButton {...args} />
    </div>
  ),
}

export const ExportAndDownloadCard: Story = {
  render: () => (
    <div className="max-w-sm">
      <ExportActionsShowcase />
    </div>
  ),
}
