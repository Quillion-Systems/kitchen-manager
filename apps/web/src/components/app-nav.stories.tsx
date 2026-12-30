import type { Meta, StoryObj } from "@storybook/react-vite"
import { CalendarDays, ChefHat, Package, Refrigerator, ShoppingCart, Store } from "lucide-react"
import { useState } from "react"
import { expect, fn, within } from "storybook/test"
import { AppNav, type AppNavItem, DEFAULT_MAIN_NAV_ITEMS } from "./app-nav"

const DEMO_USER = {
  name: "Maya Chen",
  email: "maya@justinthyme.app",
  subtitle: "Chen Household",
}

const EXPANDED_NAV_ITEMS: ReadonlyArray<AppNavItem> = [
  { key: "inventory", label: "Pantry", section: "Kitchen", count: 3, tabIcon: Refrigerator },
  { key: "products", label: "Products", section: "Kitchen", tabIcon: Package },
  { key: "recipes", label: "Recipes", section: "Kitchen", count: 12, tabIcon: ChefHat },
  { key: "meal-plan", label: "Meal plan", section: "Kitchen", tabIcon: CalendarDays },
  {
    key: "shopping",
    label: "Shopping list",
    section: "Kitchen",
    count: 5,
    tabIcon: ShoppingCart,
  },
]

// One more than the phone tab bar has room for.
const SIX_NAV_ITEMS: ReadonlyArray<AppNavItem> = [
  ...EXPANDED_NAV_ITEMS,
  { key: "stores", label: "Stores", section: "Kitchen", tabIcon: Store },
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

export const MobileFiveIcons: Story = {
  args: { layout: "mobile", items: EXPANDED_NAV_ITEMS },
  render: ResponsiveInteractive.render,
  play: async ({ canvas, userEvent }) => {
    // All five fit, so there's no "More", and each icon has its label for
    // screen readers.
    await expect(canvas.queryByRole("button", { name: "More" })).toBeNull()
    await userEvent.click(canvas.getByRole("button", { name: "Meal plan" }))
    await expect(canvas.getByRole("heading", { name: "Meal plan" })).toBeVisible()
    await expect(canvas.getByRole("button", { name: "Meal plan" })).toHaveAttribute(
      "aria-current",
      "page",
    )
  },
}

export const MobileMorePagesOpen: Story = {
  render: () => {
    const [active, setActive] = useState("shopping")
    return (
      <div className="mx-auto max-w-[390px] border-x border-border shadow-sm">
        <AppNav
          items={SIX_NAV_ITEMS}
          activeKey={active}
          onNavigate={(item) => setActive(item.key)}
          user={DEMO_USER}
          layout="mobile"
          defaultMobileDrawerOpen
        >
          <PagePlaceholder activeLabel={resolveActiveLabel(SIX_NAV_ITEMS, active)} />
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

// ─── Interaction tests ──────────────────────────────────────────────────────
// These run as Vitest tests (`pnpm test`) and in Storybook's Interactions panel.

export const SidebarStaysInView: Story = {
  args: { layout: "desktop" },
  render: (args) => (
    <AppNav {...args}>
      <div className="h-[300vh]">
        <PagePlaceholder activeLabel="Products" />
      </div>
    </AppNav>
  ),
  play: async ({ canvas }) => {
    window.scrollTo(0, document.documentElement.scrollHeight)
    const { top, bottom } = canvas
      .getByRole("button", { name: /Maya Chen/ })
      .getBoundingClientRect()
    await expect(top).toBeGreaterThan(0)
    await expect(bottom).toBeLessThanOrEqual(window.innerHeight)
    window.scrollTo(0, 0)
  },
}

export const DesktopAccountMenuDismissal: Story = {
  args: { layout: "desktop", onSignOut: fn() },
  render: ResponsiveInteractive.render,
  play: async ({ args, canvas, userEvent, step }) => {
    const trigger = canvas.getByRole("button", { name: /Maya Chen/ })

    await step("Escape closes the menu", async () => {
      await userEvent.click(trigger)
      await expect(canvas.getByRole("menu", { name: "Account actions" })).toBeVisible()
      await userEvent.keyboard("{Escape}")
      await expect(canvas.queryByRole("menu")).toBeNull()
      await expect(trigger).toHaveAttribute("aria-expanded", "false")
    })

    await step("Clicking inside the menu keeps it open", async () => {
      await userEvent.click(trigger)
      const menu = canvas.getByRole("menu", { name: "Account actions" })
      await userEvent.click(within(menu).getByText("Signed in as"))
      await expect(menu).toBeVisible()
    })

    await step("Clicking outside closes the menu", async () => {
      await userEvent.click(canvas.getByText("Products screen content"))
      await expect(canvas.queryByRole("menu")).toBeNull()
    })

    await step("Sign out closes the menu and calls onSignOut", async () => {
      await userEvent.click(trigger)
      await userEvent.click(canvas.getByRole("menuitem", { name: "Sign out" }))
      await expect(args.onSignOut).toHaveBeenCalledOnce()
      await expect(canvas.queryByRole("menu")).toBeNull()
    })
  },
}

export const MobileMenusCloseEachOther: Story = {
  args: { layout: "mobile", items: SIX_NAV_ITEMS, activeKey: "inventory" },
  render: ResponsiveInteractive.render,
  play: async ({ canvas, userEvent, step }) => {
    const accountTrigger = canvas.getByRole("button", { name: "Account menu" })
    const moreTrigger = canvas.getByRole("button", { name: "More" })

    await step("Opening More closes the account menu", async () => {
      await userEvent.click(accountTrigger)
      await expect(canvas.getByRole("menu", { name: "Account menu" })).toBeVisible()
      await userEvent.click(moreTrigger)
      await expect(canvas.getByRole("dialog", { name: "More navigation links" })).toBeVisible()
      await expect(canvas.queryByRole("menu")).toBeNull()
    })

    await step("Opening the account menu closes More", async () => {
      await userEvent.click(accountTrigger)
      await expect(canvas.getByRole("menu", { name: "Account menu" })).toBeVisible()
      await expect(canvas.queryByRole("dialog")).toBeNull()
    })

    await step("Escape closes both", async () => {
      await userEvent.keyboard("{Escape}")
      await expect(canvas.queryByRole("menu")).toBeNull()
      await userEvent.click(moreTrigger)
      await userEvent.keyboard("{Escape}")
      await expect(canvas.queryByRole("dialog")).toBeNull()
    })

    await step("Choosing a page from More closes it", async () => {
      await userEvent.click(moreTrigger)
      await userEvent.click(canvas.getByRole("button", { name: /Shopping list/ }))
      await expect(canvas.queryByRole("dialog")).toBeNull()
      await expect(canvas.getByRole("heading", { name: "Shopping list" })).toBeVisible()
    })
  },
}
