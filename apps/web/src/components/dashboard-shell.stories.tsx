import type { Meta, StoryObj } from "@storybook/react-vite"
import { Button } from "./button"
import { DashboardShell } from "./dashboard-shell"

const meta: Meta<typeof DashboardShell> = {
  title: "Layouts/DashboardShell",
  component: DashboardShell,
  parameters: { layout: "fullscreen" },
}
export default meta

type Story = StoryObj<typeof DashboardShell>

const defaultUser = {
  initials: "SR",
  name: "Sam Rivera",
  subtitle: "Home cook · 42 in pantry",
}

const defaultCounts = {
  pantry: 42,
  recipes: 48,
  "meal-plan": 4,
  "shopping-list": 6,
}

export const UseItUp: Story = {
  args: {
    activeNav: "home",
    navCounts: defaultCounts,
    user: defaultUser,
    dateLabel: "Wednesday · 7 October",
    dateLabelMobile: "Wed · 7 Oct",
    greeting: "Good evening",
    greetingName: "Sam",
    primaryAction: <Button variant="primary">+ Add groceries</Button>,
  },
  render: (args) => (
    <DashboardShell {...args}>
      <div className="grid h-[600px] place-items-center rounded-3xl border border-dashed border-border text-muted-foreground">
        content lives here
      </div>
    </DashboardShell>
  ),
}

export const PantryAtAGlance: Story = {
  args: {
    activeNav: "pantry",
    navCounts: defaultCounts,
    user: defaultUser,
    dateLabel: "Wednesday · 7 October · Last shop Saturday",
    dateLabelMobile: "42 items · Last shop Sat",
    greeting: "Your pantry",
    greetingName: "today",
    searchPlaceholder: "Search 42 items",
    primaryAction: (
      <div className="flex items-center gap-3">
        <Button variant="secondary">Scan receipt</Button>
        <Button variant="primary">+ Add items</Button>
      </div>
    ),
  },
  render: (args) => (
    <DashboardShell {...args}>
      <div className="grid h-[600px] place-items-center rounded-3xl border border-dashed border-border text-muted-foreground">
        content lives here
      </div>
    </DashboardShell>
  ),
}
