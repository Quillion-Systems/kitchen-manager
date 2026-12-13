import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { AppNav, type AppNavItem, DEFAULT_MAIN_NAV_ITEMS } from "./app-nav"

const DEMO_USER = {
  name: "Maya Chen",
  email: "maya@justinthyme.app",
  subtitle: "Chen Household",
}

const EXPANDED_NAV_ITEMS: ReadonlyArray<AppNavItem> = [
  { key: "inventory", label: "Pantry", section: "Kitchen", count: 3 },
  { key: "products", label: "Products", section: "Kitchen" },
  { key: "recipes", label: "Recipes", section: "Kitchen", count: 12 },
  { key: "meal-plan", label: "Meal plan", section: "Kitchen" },
  { key: "shopping", label: "Shopping list", section: "Kitchen", count: 5 },
]

function resolveActiveLabel(items: ReadonlyArray<AppNavItem>, activeKey: string): string {
  if (activeKey === "settings") return "Settings"
  return items.find((i) => i.key === activeKey)?.label ?? "Products"
}

function PagePlaceholder({ activeLabel }: { activeLabel: string }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="text-xs uppercase tracking-[0.06em] text-forest-700">Current page</div>
      <h1 className="text-3xl font-extrabold text-foreground sm:text-4xl">{activeLabel}</h1>
      <div className="flex min-h-64 items-center justify-center rounded-3xl border border-dashed border-input bg-surface p-6 text-sm text-muted-foreground">
        {activeLabel} screen content
      </div>
    </div>
  )
}

const meta: Meta<typeof AppNav> = {
  title: "Layouts/AppNav",
  component: AppNav,
  parameters: {
    layout: "fullscreen",
  },
  args: {
    items: DEFAULT_MAIN_NAV_ITEMS,
    activeKey: "products",
    user: DEMO_USER,
  },
}

export default meta
type Story = StoryObj<typeof AppNav>

export const ResponsiveInteractive: Story = {
  render: (args) => {
    const [active, setActive] = useState(args.activeKey)
    return (
      <AppNav {...args} activeKey={active} onNavigate={(item) => setActive(item.key)}>
        <PagePlaceholder activeLabel={resolveActiveLabel(args.items, active)} />
      </AppNav>
    )
  },
}

export const DesktopAccountMenuOpen: Story = {
  render: () => {
    const [active, setActive] = useState("inventory")
    const items = DEFAULT_MAIN_NAV_ITEMS
    return (
      <AppNav
        items={items}
        activeKey={active}
        onNavigate={(item) => setActive(item.key)}
        user={DEMO_USER}
        layout="desktop"
        defaultAccountOpen
        accountActions={[{ key: "admin", label: "Admin console", tone: "warning" }]}
      >
        <PagePlaceholder activeLabel={resolveActiveLabel(items, active)} />
      </AppNav>
    )
  },
}

export const TabletCollapsibleRail: Story = {
  render: () => {
    const [active, setActive] = useState("products")
    return (
      <div className="mx-auto max-w-[768px] border-x border-border">
        <AppNav
          items={DEFAULT_MAIN_NAV_ITEMS}
          activeKey={active}
          onNavigate={(item) => setActive(item.key)}
          user={DEMO_USER}
          layout="tablet"
          defaultTabletCollapsed
        >
          <PagePlaceholder activeLabel={resolveActiveLabel(DEFAULT_MAIN_NAV_ITEMS, active)} />
        </AppNav>
      </div>
    )
  },
}

export const MobilePhoneWidth: Story = {
  render: () => {
    const [active, setActive] = useState("inventory")
    return (
      <div className="mx-auto max-w-[390px] border-x border-border shadow-sm">
        <AppNav
          items={DEFAULT_MAIN_NAV_ITEMS}
          activeKey={active}
          onNavigate={(item) => setActive(item.key)}
          user={DEMO_USER}
          layout="mobile"
        >
          <PagePlaceholder activeLabel={resolveActiveLabel(DEFAULT_MAIN_NAV_ITEMS, active)} />
        </AppNav>
      </div>
    )
  },
}

export const MobileAccountAndSignOutOpen: Story = {
  render: () => {
    const [active, setActive] = useState("settings")
    return (
      <div className="mx-auto max-w-[390px] border-x border-border shadow-sm">
        <AppNav
          items={DEFAULT_MAIN_NAV_ITEMS}
          activeKey={active}
          onNavigate={(item) => setActive(item.key)}
          user={DEMO_USER}
          layout="mobile"
          defaultAccountOpen
        >
          <PagePlaceholder activeLabel={resolveActiveLabel(DEFAULT_MAIN_NAV_ITEMS, active)} />
        </AppNav>
      </div>
    )
  },
}

export const MobileMorePagesOpen: Story = {
  render: () => {
    const [active, setActive] = useState("shopping")
    return (
      <div className="mx-auto max-w-[390px] border-x border-border shadow-sm">
        <AppNav
          items={EXPANDED_NAV_ITEMS}
          activeKey={active}
          onNavigate={(item) => setActive(item.key)}
          user={DEMO_USER}
          layout="mobile"
          defaultMobileDrawerOpen
        >
          <PagePlaceholder activeLabel={resolveActiveLabel(EXPANDED_NAV_ITEMS, active)} />
        </AppNav>
      </div>
    )
  },
}

export const DynamicItemsAddedAndRenamed: Story = {
  render: () => {
    const [active, setActive] = useState("recipes")
    return (
      <AppNav
        items={EXPANDED_NAV_ITEMS}
        activeKey={active}
        onNavigate={(item) => setActive(item.key)}
        user={DEMO_USER}
        accountActions={[{ key: "admin", label: "Admin" }]}
      >
        <PagePlaceholder activeLabel={resolveActiveLabel(EXPANDED_NAV_ITEMS, active)} />
      </AppNav>
    )
  },
}
