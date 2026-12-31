import { useNavigate, useRouterState } from "@tanstack/react-router"
import { CalendarDays, ChefHat, House, Package, Refrigerator } from "lucide-react"
import type { ReactNode } from "react"
import { AppNav, type AppNavItem } from "#/components/app-nav"
import { Tooltips } from "#/components/tooltips"
import { signOut } from "#/lib/auth-client"

// Main destinations in the signed-in app nav. `to` is the route each opens.
export const APP_NAV_ITEMS: ReadonlyArray<AppNavItem & { to: string }> = [
  { key: "home", label: "Home", tabIcon: House, to: "/" },
  { key: "inventory", label: "Pantry", tabIcon: Refrigerator, to: "/inventory" },
  { key: "products", label: "Products", tabIcon: Package, to: "/products" },
  { key: "recipes", label: "Recipes", tabIcon: ChefHat, to: "/recipes" },
  { key: "meal-plan", label: "Meal plan", tabIcon: CalendarDays, to: "/meal-plan" },
]

// The nav item a path belongs to: the longest `to` that is the path or a
// parent of it, so /recipes/123/edit highlights Recipes. Pages outside the
// list (Settings, Admin) highlight nothing.
export function navKeyFor(pathname: string): string {
  let best: { key: string; length: number } | undefined
  for (const item of APP_NAV_ITEMS) {
    const matches =
      item.to === "/"
        ? pathname === "/"
        : pathname === item.to || pathname.startsWith(`${item.to}/`)
    if (matches && (!best || item.to.length > best.length)) {
      best = { key: item.key, length: item.to.length }
    }
  }
  return best?.key ?? ""
}

// Pages already in the new design, which brings its own light colours. The
// rest keep the old dark panel until they're redesigned.
const REDESIGNED = ["/meal-plan"]
const isRedesigned = (pathname: string) =>
  REDESIGNED.some((to) => pathname === to || pathname.startsWith(`${to}/`))

export type ShellUser = { email: string; name?: string | null; role?: string | null }

// The signed-in frame of every page: the design system's AppNav (a sidebar on
// desktop, a tab bar on mobile) with the page inside it. The highlighted item
// follows the current URL.
export function AppShell({ user, children }: { user: ShellUser; children: ReactNode }) {
  const navigate = useNavigate()
  const pathname = useRouterState({ select: (state) => state.location.pathname })

  return (
    <AppNav
      items={APP_NAV_ITEMS}
      activeKey={navKeyFor(pathname)}
      onNavigate={(item) => {
        const target = APP_NAV_ITEMS.find((i) => i.key === item.key)
        if (target) navigate({ to: target.to })
      }}
      user={{ email: user.email, name: user.name || undefined }}
      onSettingsSelect={() => navigate({ to: "/settings" })}
      onSignOut={() => signOut()}
      accountActions={
        user.role === "admin"
          ? [
              {
                key: "admin",
                label: "Admin console",
                tone: "warning",
                onSelect: () => navigate({ to: "/admin" }),
              },
            ]
          : []
      }
    >
      {isRedesigned(pathname) ? (
        children
      ) : (
        <div className="min-h-full rounded-3xl bg-neutral-950 text-neutral-100">{children}</div>
      )}
      <Tooltips />
    </AppNav>
  )
}
