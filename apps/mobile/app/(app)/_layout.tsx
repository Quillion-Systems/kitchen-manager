import { router, Stack, usePathname } from "expo-router"
import { StatusBar } from "expo-status-bar"
import { CalendarDays, ChefHat, House, Package, Refrigerator } from "lucide-react-native"
import type { ReactNode } from "react"
import { StyleSheet } from "react-native"
import { AppNav, type AppNavItem } from "../../components/AppNav"
import { signOut, useSession } from "../../lib/auth-client"
import { PowerSyncProvider } from "../../lib/powersync-provider"

// Signed-in area. Everything under (app) requires a session — the parent root
// layout's Stack.Protected guard enforces it. PowerSyncProvider lives here
// (not at the root) because there's no session to mint a sync JWT with until
// the user is authenticated, and the provider owns the DB connection.
//
// Every screen sits inside AppNav (the design system's top bar and bottom tab
// bar), the mobile counterpart of the web app shell (apps/web/src/routes/_app.tsx).
// Screens pushed on the stack (a recipe, the recipe editor) keep the nav and
// their own "← Back" link.
export default function AppLayout() {
  return (
    <PowerSyncProvider>
      <Shell>
        <Stack screenOptions={{ headerShown: false, contentStyle: styles.screen }} />
      </Shell>
    </PowerSyncProvider>
  )
}

// Main destinations, in the same order as the web nav. `to` is the screen each
// opens.
const NAV_ITEMS: ReadonlyArray<
  AppNavItem & { to: "/" | "/inventory" | "/products" | "/recipes" | "/meal-plan" }
> = [
  { key: "home", label: "Home", tabIcon: House, to: "/" },
  { key: "inventory", label: "Pantry", tabIcon: Refrigerator, to: "/inventory" },
  { key: "products", label: "Products", tabIcon: Package, to: "/products" },
  { key: "recipes", label: "Recipes", tabIcon: ChefHat, to: "/recipes" },
  { key: "meal-plan", label: "Meal plan", tabIcon: CalendarDays, to: "/meal-plan" },
]

// The nav item a path belongs to: the longest `to` that is the path or a
// parent of it, so /recipes/123/edit highlights Recipes. Settings highlights
// its account-menu entry.
function navKeyFor(pathname: string): string {
  if (pathname === "/settings") return "settings"
  let best: { key: string; length: number } | undefined
  for (const item of NAV_ITEMS) {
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

// Switching tabs starts that section fresh rather than piling screens onto the
// back stack: pop back to the first screen, then swap it for the tab's screen.
function openSection(to: string) {
  if (router.canDismiss()) router.dismissAll()
  router.replace(to as "/")
}

function Shell({ children }: { children: ReactNode }) {
  const { data: session } = useSession()
  const pathname = usePathname()
  const user = session?.user

  return (
    <>
      {/* The nav bars are light (cream), so the status bar needs dark icons. */}
      <StatusBar style="dark" />
      <AppNav
        items={NAV_ITEMS}
        activeKey={navKeyFor(pathname)}
        onNavigate={(item) => {
          const target = NAV_ITEMS.find((i) => i.key === item.key)
          // Tapping the current tab from deeper in it (a recipe) goes back to
          // the top of that tab; tapping it at the top does nothing.
          if (target && pathname !== target.to) openSection(target.to)
        }}
        user={user ? { email: user.email, name: user.name || undefined } : undefined}
        onSettingsSelect={() => {
          if (pathname !== "/settings") router.push("/settings")
        }}
        onSignOut={() => signOut()}
      >
        {children}
      </AppNav>
    </>
  )
}

const styles = StyleSheet.create({
  // Screens keep their dark styling until each is redesigned.
  screen: { backgroundColor: "#0a0a0a" },
})
