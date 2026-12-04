import Logo from "@kitchen-manager/brand/logo_light.svg"
import {
  fontSizes,
  letterSpacings,
  lineHeights,
  mobileFonts,
  primitives,
  semantics,
} from "@kitchen-manager/design-tokens"
import type { ReactNode } from "react"
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import Svg, { Path } from "react-native-svg"

// Mobile counterpart of the web DashboardShell's mobile layout (apps/web/src/
// components/dashboard-shell.tsx). Presentational wrapper: top bar (logo +
// bell + avatar), greeting block, scrollable body, bottom pill tab bar.
// Screens hand it `onTabPress` — the shell itself has no routing knowledge,
// so expo-router or anything else can drive it.

export type DashboardNavKey = "home" | "pantry" | "recipes" | "meal-plan"

export type DashboardShellProps = {
  activeNav?: DashboardNavKey
  user: {
    initials: string
    name: string
  }
  // Pre-formatted eyebrow (caller owns timezone / i18n / casing).
  dateLabel?: string
  greeting?: string
  // Rendered as italic serif, offset after a comma from `greeting`.
  greetingName?: string
  onTabPress?: (key: DashboardNavKey) => void
  // Drop-in replacement for the default bell button (icon + accessibility).
  notificationsSlot?: ReactNode
  children?: ReactNode
}

// 4 tabs on mobile — curated subset of the desktop nav. "Meal plan"
// collapses to "Plan" to fit the pill width.
const MOBILE_TABS: ReadonlyArray<{
  key: DashboardNavKey
  label: string
  activeLabel?: string
}> = [
  { key: "home", label: "Home", activeLabel: "✱ Home" },
  { key: "pantry", label: "Pantry" },
  { key: "recipes", label: "Recipes" },
  { key: "meal-plan", label: "Plan" },
]

export function DashboardShell({
  activeNav = "home",
  user,
  dateLabel,
  greeting = "Good evening",
  greetingName,
  onTabPress,
  notificationsSlot,
  children,
}: DashboardShellProps) {
  const hasGreeting = Boolean(dateLabel || greeting)
  return (
    <View style={styles.root}>
      <SafeAreaView edges={["top"]} style={styles.topSafe}>
        <View style={styles.topBar}>
          <Logo width={96} height={28} />
          <View style={styles.topBarRight}>
            {notificationsSlot ?? <BellButton />}
            <View accessibilityRole="image" accessibilityLabel={user.name} style={styles.avatar}>
              <Text style={styles.avatarText}>{user.initials}</Text>
            </View>
          </View>
        </View>
      </SafeAreaView>
      <ScrollView contentContainerStyle={styles.body}>
        {hasGreeting ? (
          <View style={styles.greeting}>
            {dateLabel ? <Text style={styles.greetingDate}>{dateLabel}</Text> : null}
            {greeting ? (
              <Text style={styles.greetingText}>
                {greeting}
                {greetingName ? (
                  <>
                    <Text style={styles.greetingSeparator}>, </Text>
                    <Text style={styles.greetingName}>{greetingName}</Text>
                  </>
                ) : null}
              </Text>
            ) : null}
          </View>
        ) : null}
        {children}
      </ScrollView>
      <SafeAreaView edges={["bottom"]} style={styles.tabBarSafe} pointerEvents="box-none">
        <View style={styles.tabBar}>
          {MOBILE_TABS.map((tab) => {
            const active = activeNav === tab.key
            return (
              <Pressable
                key={tab.key}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => onTabPress?.(tab.key)}
                style={[styles.tab, active ? styles.tabActive : styles.tabInactive]}
              >
                <Text style={active ? styles.tabTextActive : styles.tabTextInactive}>
                  {active ? (tab.activeLabel ?? tab.label) : tab.label}
                </Text>
              </Pressable>
            )
          })}
        </View>
      </SafeAreaView>
    </View>
  )
}

function BellButton() {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Notifications"
      style={styles.bellButton}
    >
      <Svg width={18} height={18} viewBox="0 0 18 18" fill="none">
        <Path
          d="M4.5 13.5V8a4.5 4.5 0 1 1 9 0v5.5"
          stroke={semantics.mutedForeground}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M3 13.5h12"
          stroke={semantics.mutedForeground}
          strokeWidth={2}
          strokeLinecap="round"
        />
        <Path
          d="M7.5 15.5a1.5 1.5 0 0 0 3 0"
          stroke={semantics.mutedForeground}
          strokeWidth={2}
          strokeLinecap="round"
        />
      </Svg>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  root: {
    backgroundColor: semantics.background,
    flex: 1,
  },
  topSafe: {
    backgroundColor: semantics.background,
  },
  topBar: {
    alignItems: "center",
    flexDirection: "row",
    height: 56,
    justifyContent: "space-between",
    paddingHorizontal: 20,
  },
  topBarRight: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
  },
  avatar: {
    alignItems: "center",
    backgroundColor: semantics.soft,
    borderRadius: 999,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  avatarText: {
    color: semantics.softForeground,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.sm,
  },
  bellButton: {
    alignItems: "center",
    backgroundColor: semantics.surface,
    borderColor: semantics.border,
    borderRadius: 999,
    borderWidth: 1,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  body: {
    paddingBottom: 96, // Leave room for the floating tab bar.
    paddingHorizontal: 16,
  },
  greeting: {
    gap: 4,
    paddingBottom: 24,
    paddingTop: 8,
  },
  greetingDate: {
    color: primitives.forest[700],
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.xs,
    letterSpacing: fontSizes.xs * 0.06,
    textTransform: "uppercase",
  },
  greetingText: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: 32,
    letterSpacing: 32 * letterSpacings.tightest,
    lineHeight: 32 * lineHeights.tight,
  },
  greetingSeparator: {
    fontFamily: mobileFonts.sansExtrabold,
  },
  greetingName: {
    fontFamily: mobileFonts.serifItalic,
    fontSize: 32,
    // Serif lines up visually when its letterSpacing isn't negative.
    letterSpacing: 0,
  },
  tabBarSafe: {
    bottom: 0,
    left: 0,
    position: "absolute",
    right: 0,
  },
  tabBar: {
    alignItems: "center",
    backgroundColor: semantics.foreground,
    borderRadius: 30,
    flexDirection: "row",
    height: 60,
    marginBottom: 8,
    marginHorizontal: 16,
    padding: 6,
  },
  tab: {
    alignItems: "center",
    borderRadius: 24,
    height: 48,
    justifyContent: "center",
    paddingHorizontal: 18,
  },
  // Active tab hugs its label; inactive tabs share the remaining space.
  tabActive: {
    backgroundColor: semantics.accent,
  },
  tabInactive: {
    flex: 1,
  },
  tabTextActive: {
    color: semantics.accentForeground,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.sm,
  },
  tabTextInactive: {
    color: primitives.forest[200],
    fontFamily: mobileFonts.sansMedium,
    fontSize: fontSizes.sm,
  },
})
