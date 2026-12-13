import type { Meta, StoryObj } from "@storybook/react-vite"
import { Avatar, AvatarGroup, type HouseholdMember, HouseholdRoster } from "./avatar"

const HOUSEHOLD: HouseholdMember[] = [
  {
    id: "mc",
    name: "Maya Chen",
    role: "Household owner",
    statusLabel: "Synced",
    statusTone: "success",
    avatarTone: "primary",
  },
  {
    id: "sr",
    name: "Sam Rivera",
    role: "Home cook",
    statusLabel: "Synced",
    statusTone: "success",
    avatarTone: "soft",
  },
  {
    id: "lc",
    name: "Leo Chen",
    role: "Member",
    statusLabel: "Shopping now",
    statusTone: "warning",
    avatarTone: "sage",
  },
  {
    id: "jp",
    name: "Jamie Park",
    role: "Shared cookbook",
    statusLabel: "Invited",
    statusTone: "neutral",
    avatarTone: "muted",
  },
]

const meta: Meta<typeof Avatar> = {
  title: "Primitives/Avatar",
  component: Avatar,
  args: {
    name: "Maya Chen",
    size: "lg",
    tone: "primary",
  },
}

export default meta
type Story = StoryObj<typeof Avatar>

export const Playground: Story = {}

export const SizesAndBadges: Story = {
  render: () => (
    <div className="flex flex-wrap items-end gap-6">
      {(["sm", "md", "lg", "xl"] as const).map((size) => (
        <div key={size} className="flex flex-col items-center gap-2">
          <Avatar name="Maya Chen" size={size} />
          <span className="text-2xs uppercase tracking-[0.06em] tabular-nums text-forest-700">
            {size}
          </span>
        </div>
      ))}
      <div className="flex flex-col items-center gap-2">
        <Avatar name="Maya Chen" size="lg" tone="soft" badgeCount={3} />
        <span className="text-2xs uppercase tracking-[0.06em] text-forest-700">expiring</span>
      </div>
      <div className="flex flex-col items-center gap-2">
        <AvatarGroup
          max={2}
          items={[
            { id: "1", name: "Maya Chen", tone: "sage" },
            { id: "2", name: "Sam Rivera", tone: "primary" },
            { id: "3", name: "Leo Chen" },
            { id: "4", name: "Jamie Park" },
          ]}
        />
        <span className="text-2xs uppercase tracking-[0.06em] text-forest-700">household</span>
      </div>
    </div>
  ),
}

export const HouseholdMembersCard: Story = {
  render: () => (
    <div className="max-w-md">
      <HouseholdRoster members={HOUSEHOLD} />
    </div>
  ),
}
