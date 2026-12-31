import { fontSizes, mobileFonts, semantics } from "@kitchen-manager/design-tokens"
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from "react-native"
import { useSlider } from "./motion"

export type TabOption = {
  value: string
  label: string
}

export type TabsProps = {
  options: ReadonlyArray<TabOption>
  value: string
  onValueChange: (value: string) => void
  variant?: "underline" | "mobile-dark" | "mobile-light"
  // Spreads underlined tabs over the whole width when they fit.
  spread?: boolean
  testID?: string
}

export function Tabs({
  options,
  value,
  onValueChange,
  variant = "underline",
  spread = false,
  testID,
}: TabsProps) {
  const { measure, slider } = useSlider(value)

  if (variant === "mobile-dark") {
    return (
      <View testID={testID} accessibilityRole="tablist" style={styles.darkBar}>
        {options.map((option) => {
          const active = option.value === value
          return (
            <Pressable
              key={option.value}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => onValueChange(option.value)}
              style={[styles.darkTab, active && styles.darkTabActive]}
            >
              <Text
                numberOfLines={1}
                style={active ? styles.darkLabelActive : styles.darkLabelInactive}
              >
                {active ? `✱ ${option.label}` : option.label}
              </Text>
            </Pressable>
          )
        })}
      </View>
    )
  }

  if (variant === "mobile-light") {
    return (
      <View testID={testID} accessibilityRole="tablist" style={styles.lightBar}>
        {options.map((option) => {
          const active = option.value === value
          return (
            <Pressable
              key={option.value}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => onValueChange(option.value)}
              style={({ pressed }) => [
                styles.lightTab,
                active ? styles.lightTabActive : pressed && styles.lightTabPressed,
              ]}
            >
              <View style={[styles.lightDot, active && styles.lightDotActive]} />
              <Text
                numberOfLines={1}
                style={[styles.lightLabel, active ? styles.lightLabelActive : null]}
              >
                {option.label}
              </Text>
            </Pressable>
          )
        })}
      </View>
    )
  }

  // Underline tabs can outgrow the screen (recipe sections), so they scroll
  // horizontally like the web's overflow-x-auto row. The baseline is drawn
  // behind the ScrollView (which clips overflow) so the active tab's thicker
  // underline sits over it, mirroring web's -mb-[1.5px] overlap.
  return (
    <View testID={testID} style={styles.underlineBar}>
      <View pointerEvents="none" style={styles.underlineBaseline} />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        accessibilityRole="tablist"
        contentContainerStyle={[styles.underlineContent, spread && styles.underlineSpread]}
      >
        {slider ? <Animated.View style={[styles.underlineActive, slider]} /> : null}
        {options.map((option) => {
          const active = option.value === value
          return (
            <Pressable
              key={option.value}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => onValueChange(option.value)}
              onLayout={measure(option.value)}
              style={styles.underlineTab}
            >
              <Text style={[styles.underlineLabel, active && styles.underlineLabelActive]}>
                {option.label}
              </Text>
            </Pressable>
          )
        })}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  darkBar: {
    alignItems: "center",
    alignSelf: "stretch",
    backgroundColor: semantics.foreground,
    borderRadius: 999,
    flexDirection: "row",
    gap: 4,
    maxWidth: 448,
    padding: 6,
  },
  darkLabelActive: {
    color: semantics.accentForeground,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.sm,
  },
  darkLabelInactive: {
    color: semantics.soft,
    fontFamily: mobileFonts.sansMedium,
    fontSize: fontSizes.sm,
  },
  darkTab: {
    alignItems: "center",
    borderRadius: 999,
    flex: 1,
    height: 48,
    justifyContent: "center",
    minWidth: 0,
    paddingHorizontal: 14,
  },
  // Active tab hugs its label (with extra padding) instead of sharing space,
  // same as DashboardShell's pill bar.
  darkTabActive: {
    backgroundColor: semantics.accent,
    flex: 0,
    paddingHorizontal: 20,
  },
  lightBar: {
    alignItems: "center",
    alignSelf: "stretch",
    backgroundColor: semantics.surface,
    borderColor: semantics.border,
    borderRadius: 24,
    borderWidth: 1,
    flexDirection: "row",
    gap: 4,
    justifyContent: "space-around",
    maxWidth: 448,
    padding: 8,
  },
  lightDot: {
    backgroundColor: "transparent",
    borderRadius: 999,
    height: 6,
    width: 6,
  },
  lightDotActive: { backgroundColor: semantics.primary },
  lightLabel: {
    color: semantics.primary,
    fontFamily: mobileFonts.sansMedium,
    fontSize: fontSizes.xs,
  },
  lightLabelActive: { fontFamily: mobileFonts.sansBold },
  lightTab: {
    alignItems: "center",
    borderRadius: 16,
    flex: 1,
    gap: 4,
    height: 56,
    justifyContent: "center",
    minWidth: 0,
    paddingHorizontal: 8,
  },
  lightTabActive: { backgroundColor: semantics.soft },
  lightTabPressed: { backgroundColor: semantics.background },
  underlineActive: {
    backgroundColor: semantics.primary,
    bottom: 0,
    height: 3,
    left: 0,
    position: "absolute",
  },
  underlineBar: { position: "relative" },
  underlineBaseline: {
    backgroundColor: semantics.border,
    bottom: 0,
    height: 1.5,
    left: 0,
    position: "absolute",
    right: 0,
  },
  underlineContent: { gap: 24 },
  underlineLabel: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.base,
  },
  underlineLabelActive: { color: semantics.primary },
  underlineSpread: { flexGrow: 1, justifyContent: "space-between" },
  underlineTab: {
    height: 44,
    justifyContent: "center",
  },
})
