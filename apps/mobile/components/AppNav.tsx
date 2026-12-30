import Logo from "@kitchen-manager/brand/logo_light.svg"
import { fontSizes, mobileFonts, primitives, semantics } from "@kitchen-manager/design-tokens"
import {
  CalendarDays,
  ChefHat,
  ChevronDown,
  House,
  LogOut,
  type LucideIcon,
  MoreHorizontal,
  Refrigerator,
  Settings,
  ShoppingCart,
  X,
} from "lucide-react-native"
import { type ReactNode, useState } from "react"
import { Animated, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { Avatar } from "./Avatar"
import { IconButton, iconButtonIconColor } from "./IconButton"
import { useSlider } from "./motion"

// Mobile counterpart of the web AppNav's `layout="mobile"` branch: top bar
// (logo + account menu), content slot, bottom pill tab bar with an optional
// "More" sheet. Like DashboardShell it has no routing knowledge — callers
// pass `onNavigate` and drive expo-router (or anything else) themselves.

export type AppNavItem = {
  key: string
  label: string
  href?: string
  section?: string
  count?: number
  icon?: ReactNode
  // Stands for the item in the tab bar, where the label is only read out.
  // Without one the tab shows its label.
  tabIcon?: LucideIcon
}

export type AppNavAccountAction = {
  key: string
  label: string
  href?: string
  tone?: "default" | "warning" | "destructive"
  onSelect?: () => void
}

export type AppNavUser = {
  email: string
  name?: string
  initials?: string
  avatarSrc?: string
  subtitle?: string
}

export type AppNavProps = {
  items: ReadonlyArray<AppNavItem>
  activeKey: string
  onNavigate?: (item: AppNavItem) => void
  user?: AppNavUser
  onSignOut?: () => void
  onSettingsSelect?: () => void
  // Optional extra items inside the account menu (e.g. Admin).
  accountActions?: ReadonlyArray<AppNavAccountAction>
  defaultAccountOpen?: boolean
  defaultMobileDrawerOpen?: boolean
  children?: ReactNode
}

// The menu as designed. Pantry holds everything the household buys, so there's
// no separate Products page.
export const DEFAULT_MAIN_NAV_ITEMS: ReadonlyArray<AppNavItem> = [
  { key: "home", label: "Home", tabIcon: House },
  { key: "inventory", label: "Pantry", tabIcon: Refrigerator },
  { key: "recipes", label: "Recipes", tabIcon: ChefHat },
  { key: "meal-plan", label: "Meal plan", tabIcon: CalendarDays },
  { key: "shopping", label: "Shopping list", tabIcon: ShoppingCart },
]

// Stands for the More tab where the others go by their key.
const MORE = "__more"

const TOP_BAR_HEIGHT = 56
// Logo artwork is 385×103; keep the aspect ratio at the web's 24px height.
const LOGO_HEIGHT = 24
const LOGO_WIDTH = Math.round((LOGO_HEIGHT * 385) / 103)

export function AppNav({
  items = DEFAULT_MAIN_NAV_ITEMS,
  activeKey,
  onNavigate,
  user,
  onSignOut,
  onSettingsSelect,
  accountActions = [],
  defaultAccountOpen = false,
  defaultMobileDrawerOpen = false,
  children,
}: AppNavProps) {
  const [accountOpen, setAccountOpen] = useState(defaultAccountOpen)
  const [moreOpen, setMoreOpen] = useState(defaultMobileDrawerOpen)
  const insets = useSafeAreaInsets()

  // The bottom tab bar fits 5 destinations as icons, 4 as words. With more, the
  // last place goes to a "More" sheet for the rest.
  const maxTabs = items.every((item) => item.tabIcon) ? 5 : 4
  const hasOverflowTabs = items.length > maxTabs
  const primaryTabs = hasOverflowTabs ? items.slice(0, maxTabs - 1) : items
  const overflowTabs = hasOverflowTabs ? items.slice(maxTabs - 1) : []
  const activeInOverflow = overflowTabs.some((tab) => tab.key === activeKey)
  // The highlight behind the picked tab, which slides to the next one.
  const { measure, slider } = useSlider(activeInOverflow ? MORE : activeKey)
  const hasActive = activeInOverflow || primaryTabs.some((tab) => tab.key === activeKey)
  const settingsActive = activeKey === "settings"

  function handleItemPress(item: AppNavItem) {
    onNavigate?.(item)
    setMoreOpen(false)
  }

  function triggerSettings() {
    setAccountOpen(false)
    if (onSettingsSelect) {
      onSettingsSelect()
    } else {
      onNavigate?.({ key: "settings", label: "Settings" })
    }
  }

  return (
    <View style={styles.root}>
      {/* ─── Top bar ─────────────────────────────────────────────────── */}
      <View style={[styles.topBarSafe, { paddingTop: insets.top }]}>
        <View style={styles.topBar}>
          <View accessible accessibilityRole="image" accessibilityLabel="Just in Thyme">
            <Logo width={LOGO_WIDTH} height={LOGO_HEIGHT} />
          </View>
          {user ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Account menu"
              accessibilityState={{ expanded: accountOpen }}
              onPress={() => {
                setAccountOpen((prev) => !prev)
                setMoreOpen(false)
              }}
              style={({ pressed }) => [styles.accountButton, pressed && styles.accountPressed]}
            >
              <Avatar
                name={user.name ?? user.email}
                initials={user.initials}
                src={user.avatarSrc}
                tone="soft"
                size="sm"
              />
              <View style={accountOpen ? styles.chevronOpen : null}>
                <ChevronDown size={14} color={semantics.primary} strokeWidth={2} />
              </View>
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* ─── Page content slot ───────────────────────────────────────── */}
      {/* No ScrollView here: screens own their scrolling (FlatList etc.), and
          the tab bar sits in-flow below so content never hides behind it. */}
      <View style={styles.content}>{children}</View>

      {/* ─── Bottom pill tab bar ─────────────────────────────────────── */}
      <View style={[styles.tabBarSafe, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <View accessibilityRole="tablist" style={styles.tabBar}>
          {slider && hasActive ? (
            <Animated.View pointerEvents="none" style={[styles.tabHighlight, slider]} />
          ) : null}
          {primaryTabs.map((tab) => {
            const active = tab.key === activeKey
            const Icon = tab.tabIcon
            return (
              <Pressable
                key={tab.key}
                accessibilityRole="tab"
                accessibilityLabel={tab.label}
                accessibilityState={{ selected: active }}
                onPress={() => handleItemPress(tab)}
                onLayout={measure(tab.key)}
                style={[
                  styles.tab,
                  active && styles.tabActive,
                  // Icons share the width evenly.
                  (Icon || !active) && styles.tabEven,
                ]}
              >
                {Icon ? (
                  <Icon
                    size={24}
                    color={active ? semantics.accentForeground : semantics.soft}
                    strokeWidth={active ? 2.5 : 2}
                  />
                ) : (
                  <Text
                    numberOfLines={1}
                    style={active ? styles.tabTextActive : styles.tabTextInactive}
                  >
                    {active ? `✱ ${tab.label}` : tab.label}
                  </Text>
                )}
              </Pressable>
            )
          })}
          {hasOverflowTabs ? (
            <Pressable
              accessibilityRole="tab"
              accessibilityLabel="More"
              accessibilityState={{ selected: activeInOverflow, expanded: moreOpen }}
              onPress={() => {
                setMoreOpen((prev) => !prev)
                setAccountOpen(false)
              }}
              onLayout={measure(MORE)}
              style={[styles.tab, styles.tabEven]}
            >
              <MoreHorizontal
                size={24}
                color={activeInOverflow ? semantics.accentForeground : semantics.soft}
                strokeWidth={2}
              />
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* ─── Account menu ────────────────────────────────────────────── */}
      {user ? (
        <Modal
          visible={accountOpen}
          transparent
          statusBarTranslucent
          navigationBarTranslucent
          animationType="fade"
          onRequestClose={() => setAccountOpen(false)}
        >
          {/* Transparent full-screen catcher = web's outside-click dismiss. */}
          <Pressable style={styles.menuBackdrop} onPress={() => setAccountOpen(false)}>
            <Pressable
              accessibilityRole="menu"
              accessibilityLabel="Account menu"
              onPress={(e) => e.stopPropagation()}
              style={[styles.menu, { top: insets.top + TOP_BAR_HEIGHT + 8 }]}
            >
              <View style={styles.menuHeader}>
                <Text style={styles.menuEyebrow}>Signed in as</Text>
                <Text numberOfLines={1} style={styles.menuEmail}>
                  {user.email}
                </Text>
              </View>
              <Pressable
                accessibilityRole="menuitem"
                accessibilityState={{ selected: settingsActive }}
                onPress={triggerSettings}
                style={({ pressed }) => [
                  styles.menuItem,
                  settingsActive ? styles.menuItemActive : pressed && styles.menuItemPressed,
                ]}
              >
                <Settings size={16} color={semantics.primary} strokeWidth={2} />
                <Text style={[styles.menuItemText, settingsActive && styles.menuItemTextActive]}>
                  Settings
                </Text>
              </Pressable>
              {accountActions.map((action) => (
                <Pressable
                  key={action.key}
                  accessibilityRole="menuitem"
                  onPress={() => {
                    setAccountOpen(false)
                    action.onSelect?.()
                  }}
                  style={({ pressed }) => [styles.menuItem, pressed && styles.menuItemPressed]}
                >
                  <Text style={[styles.menuItemText, actionToneStyles[action.tone ?? "default"]]}>
                    {action.label}
                  </Text>
                </Pressable>
              ))}
              <View style={styles.menuDivider} />
              <Pressable
                accessibilityRole="menuitem"
                onPress={() => {
                  setAccountOpen(false)
                  onSignOut?.()
                }}
                style={({ pressed }) => [styles.menuItem, pressed && styles.signOutPressed]}
              >
                <LogOut size={16} color={semantics.destructive} strokeWidth={2} />
                <Text style={[styles.menuItemText, styles.signOutText]}>Sign out</Text>
              </Pressable>
            </Pressable>
          </Pressable>
        </Modal>
      ) : null}

      {/* ─── "More" sheet ────────────────────────────────────────────── */}
      {overflowTabs.length > 0 ? (
        <Modal
          visible={moreOpen}
          transparent
          statusBarTranslucent
          navigationBarTranslucent
          animationType="fade"
          onRequestClose={() => setMoreOpen(false)}
        >
          <Pressable
            style={[styles.sheetBackdrop, { paddingBottom: Math.max(insets.bottom, 12) }]}
            onPress={() => setMoreOpen(false)}
          >
            <Pressable
              accessibilityViewIsModal
              accessibilityLabel="More navigation links"
              onPress={(e) => e.stopPropagation()}
              style={styles.sheet}
            >
              <View style={styles.sheetHeader}>
                <Text style={styles.sheetTitle}>More pages</Text>
                <IconButton
                  variant="ghost"
                  size="sm"
                  accessibilityLabel="Close more pages"
                  onPress={() => setMoreOpen(false)}
                >
                  <X size={16} color={iconButtonIconColor.ghost} strokeWidth={2} />
                </IconButton>
              </View>
              <ScrollView contentContainerStyle={styles.sheetList}>
                {overflowTabs.map((item) => {
                  const active = item.key === activeKey
                  return (
                    <Pressable
                      key={item.key}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      onPress={() => handleItemPress(item)}
                      style={({ pressed }) => [
                        styles.sheetItem,
                        active ? styles.sheetItemActive : pressed && styles.sheetItemPressed,
                      ]}
                    >
                      <Text
                        numberOfLines={1}
                        style={[styles.sheetItemText, active && styles.sheetItemTextActive]}
                      >
                        {item.label}
                      </Text>
                      {typeof item.count === "number" && item.count > 0 ? (
                        <View style={[styles.count, active && styles.countActive]}>
                          <Text style={[styles.countText, active && styles.countTextActive]}>
                            {item.count}
                          </Text>
                        </View>
                      ) : null}
                    </Pressable>
                  )
                })}
              </ScrollView>
            </Pressable>
          </Pressable>
        </Modal>
      ) : null}
    </View>
  )
}

const actionToneStyles = StyleSheet.create({
  default: {},
  destructive: { color: semantics.destructive },
  warning: { color: primitives.amber[700] },
})

const styles = StyleSheet.create({
  accountButton: {
    alignItems: "center",
    backgroundColor: semantics.surface,
    borderColor: semantics.border,
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: "row",
    gap: 6,
    paddingBottom: 4,
    paddingLeft: 4,
    paddingRight: 10,
    paddingTop: 4,
  },
  accountPressed: { backgroundColor: semantics.muted },
  chevronOpen: { transform: [{ rotate: "180deg" }] },
  content: { flex: 1, minHeight: 0 },
  count: {
    backgroundColor: semantics.soft,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  countActive: { backgroundColor: semantics.accent },
  countText: {
    color: semantics.primary,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.xs,
    fontVariant: ["tabular-nums"],
  },
  countTextActive: { color: semantics.accentForeground },
  menu: {
    backgroundColor: semantics.surface,
    borderColor: semantics.border,
    borderRadius: 16,
    borderWidth: 1,
    elevation: 8,
    gap: 4,
    padding: 8,
    position: "absolute",
    right: 16,
    shadowColor: primitives.forest[900],
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.18,
    shadowRadius: 20,
    width: 240,
  },
  menuBackdrop: { flex: 1 },
  menuDivider: { backgroundColor: semantics.border, height: 1, marginVertical: 2 },
  menuEmail: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.xs,
  },
  menuEyebrow: {
    color: primitives.forest[700],
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes["2xs"],
    letterSpacing: fontSizes["2xs"] * 0.06,
    textTransform: "uppercase",
  },
  menuHeader: {
    borderBottomColor: semantics.border,
    borderBottomWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  menuItem: {
    alignItems: "center",
    borderRadius: 12,
    flexDirection: "row",
    gap: 10,
    height: 44,
    paddingHorizontal: 12,
  },
  menuItemActive: { backgroundColor: semantics.soft },
  menuItemPressed: { backgroundColor: semantics.background },
  menuItemText: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.sm,
  },
  menuItemTextActive: { color: semantics.primary, fontFamily: mobileFonts.sansBold },
  root: { backgroundColor: semantics.background, flex: 1 },
  sheet: {
    alignSelf: "center",
    backgroundColor: semantics.surface,
    borderColor: semantics.border,
    borderRadius: 24,
    borderWidth: 1,
    elevation: 8,
    gap: 4,
    maxHeight: "70%",
    maxWidth: 448,
    padding: 12,
    shadowColor: primitives.forest[900],
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.18,
    shadowRadius: 20,
    width: "100%",
  },
  sheetBackdrop: {
    backgroundColor: "rgba(19,36,26,0.45)",
    flex: 1,
    justifyContent: "flex-end",
    paddingHorizontal: 12,
  },
  sheetHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingBottom: 4,
    paddingHorizontal: 8,
  },
  sheetItem: {
    alignItems: "center",
    borderRadius: 16,
    flexDirection: "row",
    height: 48,
    justifyContent: "space-between",
    paddingHorizontal: 16,
  },
  sheetItemActive: { backgroundColor: semantics.primary },
  sheetItemPressed: { backgroundColor: semantics.background },
  sheetItemText: {
    color: semantics.foreground,
    flexShrink: 1,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.sm,
  },
  sheetItemTextActive: { color: semantics.accent, fontFamily: mobileFonts.sansBold },
  sheetList: { gap: 4 },
  sheetTitle: {
    color: primitives.forest[700],
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.xs,
    letterSpacing: fontSizes.xs * 0.06,
    textTransform: "uppercase",
  },
  signOutPressed: { backgroundColor: primitives.rust[300] },
  signOutText: { color: semantics.destructive },
  tab: {
    alignItems: "center",
    borderRadius: 999,
    height: 48,
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  // As words, the active tab hugs its "✱ Label" while inactive tabs share the remaining
  // width — DashboardShell's approach, so the longer active label doesn't
  // truncate on narrow phones.
  tabActive: { paddingHorizontal: 16 },
  tabBar: {
    alignItems: "center",
    alignSelf: "center",
    backgroundColor: semantics.foreground,
    borderRadius: 999,
    elevation: 6,
    flexDirection: "row",
    gap: 4,
    height: 60,
    maxWidth: 448,
    padding: 6,
    shadowColor: primitives.forest[900],
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    width: "100%",
  },
  tabBarSafe: {
    backgroundColor: semantics.background,
    paddingHorizontal: 12,
    paddingTop: 8,
  },
  tabHighlight: {
    backgroundColor: semantics.accent,
    borderRadius: 999,
    height: 48,
    left: 0,
    position: "absolute",
    top: 6,
  },
  tabEven: { flex: 1, minWidth: 0 },
  tabTextActive: {
    color: semantics.accentForeground,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.sm,
  },
  tabTextInactive: {
    color: semantics.soft,
    fontFamily: mobileFonts.sansMedium,
    fontSize: fontSizes.sm,
  },
  topBar: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    height: TOP_BAR_HEIGHT,
    justifyContent: "space-between",
    paddingHorizontal: 16,
  },
  topBarSafe: {
    backgroundColor: semantics.background,
    borderBottomColor: semantics.border,
    borderBottomWidth: 1,
  },
})
