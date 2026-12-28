import { fontSizes, mobileFonts, semantics } from "@kitchen-manager/design-tokens"
import { ChevronLeft } from "lucide-react-native"
import { Pressable, StyleSheet, Text, type ViewStyle } from "react-native"

// RN mirror of apps/web/src/components/breadcrumbs.tsx. A phone only has room
// for the web's compact form, so this is always the "‹ Parent" back pill.
export type BreadcrumbItem = {
  id: string
  label: string
  onPress?: () => void
}

export type BreadcrumbsProps = {
  items: ReadonlyArray<BreadcrumbItem>
  style?: ViewStyle
  testID?: string
}

export function Breadcrumbs({ items, style, testID }: BreadcrumbsProps) {
  const parent = items[items.length - 2]
  if (!parent) return null
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={`Back to ${parent.label}`}
      onPress={parent.onPress}
      style={({ pressed }) => [styles.pill, pressed && styles.pillPressed, style]}
    >
      <ChevronLeft size={16} color={semantics.primary} />
      <Text numberOfLines={1} style={styles.label}>
        {parent.label}
      </Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  label: {
    color: semantics.primary,
    flexShrink: 1,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.sm,
  },
  pill: {
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: semantics.muted,
    borderRadius: 999,
    flexDirection: "row",
    gap: 6,
    height: 44,
    maxWidth: "100%",
    paddingLeft: 10,
    paddingRight: 16,
  },
  pillPressed: { backgroundColor: semantics.border },
})
