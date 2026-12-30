import type { Meta, StoryObj } from "@storybook/react-vite"
import { StatCard } from "./stat-card"

const meta: Meta<typeof StatCard> = {
  title: "Not used yet/StatCard",
  component: StatCard,
  parameters: { layout: "centered" },
  argTypes: {
    tone: {
      control: "select",
      options: ["dark", "light", "accent"],
    },
    label: { control: "text" },
    value: { control: "text" },
    delta: { control: "text" },
    caption: { control: "text" },
  },
  args: {
    tone: "dark",
    label: "Expiring this week",
    value: "6",
    delta: "+2",
    caption: "vs last week",
  },
}
export default meta

type Story = StoryObj<typeof StatCard>

export const Dark: Story = { args: { tone: "dark" } }
export const Light: Story = {
  args: { tone: "light" },
  parameters: { backgrounds: { value: "white" } },
}
export const Accent: Story = {
  args: { tone: "accent" },
  parameters: { backgrounds: { value: "white" } },
}

// Omit `delta` + `caption` to get a bare value tile. The footer row vanishes
// so the card hugs its reduced content.
export const NoDelta: Story = {
  args: { tone: "dark", delta: undefined, caption: undefined },
}

// The three tones side by side, as the Figma component set presents them.
export const AllTones: Story = {
  parameters: { layout: "padded", backgrounds: { value: "white" } },
  render: () => (
    <div className="flex flex-wrap gap-4">
      <StatCard
        tone="dark"
        label="Expiring this week"
        value="6"
        delta="+2"
        caption="vs last week"
      />
      <StatCard
        tone="light"
        label="Expiring this week"
        value="6"
        delta="+2"
        caption="vs last week"
      />
      <StatCard
        tone="accent"
        label="Expiring this week"
        value="6"
        delta="+2"
        caption="vs last week"
      />
    </div>
  ),
}
