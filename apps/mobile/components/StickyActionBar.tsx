import { fontSizes, mobileFonts, primitives, semantics } from "@kitchen-manager/design-tokens"
import type { ReactNode } from "react"
import { StyleSheet, Text, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { Button } from "./Button"

export type StickyActionBarProps = {
  eyebrow: ReactNode
  value: ReactNode
  actionLabel: string
  onAction?: () => void
  disabled?: boolean
  loading?: boolean
  // Add the device's bottom inset below the bar so it clears the home
  // indicator. On by default because the bar is meant to sit at the bottom of
  // a screen; turn off when it's rendered inside something that already pads.
  respectSafeArea?: boolean
  testID?: string
}

export function StickyActionBar({
  eyebrow,
  value,
  actionLabel,
  onAction,
  disabled,
  loading,
  respectSafeArea = true,
  testID,
}: StickyActionBarProps) {
  const insets = useSafeAreaInsets()
  const bottom = respectSafeArea ? Math.max(insets.bottom, 12) : 0

  return (
    <View testID={testID} style={[styles.outer, { paddingBottom: bottom }]}>
      <View style={styles.bar}>
        <View style={styles.text}>
          {typeof eyebrow === "string" ? (
            <Text numberOfLines={1} style={styles.eyebrow}>
              {eyebrow}
            </Text>
          ) : (
            eyebrow
          )}
          {typeof value === "string" || typeof value === "number" ? (
            <Text numberOfLines={1} style={styles.value}>
              {value}
            </Text>
          ) : (
            value
          )}
        </View>
        <Button
          variant="primary"
          size="lg"
          onPress={onAction}
          disabled={disabled}
          loading={loading}
        >
          {actionLabel}
        </Button>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  bar: {
    alignItems: "center",
    backgroundColor: semantics.surface,
    borderColor: semantics.border,
    borderRadius: 24,
    borderWidth: 1,
    elevation: 8,
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
    paddingLeft: 16,
    paddingRight: 12,
    paddingVertical: 12,
    // shadow-lg
    shadowColor: primitives.forest[900],
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.12,
    shadowRadius: 15,
    width: "100%",
  },
  eyebrow: {
    color: primitives.forest[700],
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.xs,
  },
  outer: { width: "100%" },
  text: { flex: 1, gap: 2, minWidth: 0 },
  value: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.md,
    fontVariant: ["tabular-nums"],
  },
})
