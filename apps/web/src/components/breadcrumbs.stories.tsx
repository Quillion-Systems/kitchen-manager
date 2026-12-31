import type { Meta, StoryObj } from "@storybook/react-vite"
import { Breadcrumbs } from "./breadcrumbs"

const TRAIL = [
  { id: "root", label: "Inventory" },
  { id: "cat", label: "Produce" },
  { id: "item", label: "Butternut squash" },
]

const meta: Meta<typeof Breadcrumbs> = {
  title: "Not used yet/Breadcrumbs",
  component: Breadcrumbs,
  args: {
    items: TRAIL,
    separator: "slash",
    mobileBackCrumb: true,
  },
}

export default meta
type Story = StoryObj<typeof Breadcrumbs>

export const SlashTrail: Story = {}

export const ChevronTrail: Story = {
  args: {
    separator: "chevron",
    mobileBackCrumb: false,
  },
}

export const MobileBackCrumbPreview: Story = {
  render: () => (
    <div className="max-w-[320px] rounded-2xl border border-border bg-surface p-4">
      <Breadcrumbs items={TRAIL} separator="chevron" compact />
    </div>
  ),
}
