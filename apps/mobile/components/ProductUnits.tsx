import { fontSizes, mobileFonts, semantics } from "@kitchen-manager/design-tokens"
import { StyleSheet, Text, View, type ViewStyle } from "react-native"
import { EmptyState } from "./EmptyState"

// RN mirror of apps/web/src/components/product-units.tsx — a product's own units
// and conversions, one per row ("1 bottle = 300 ml").
export type ProductUnitConversion = {
  id: string
  // "1 bottle"
  from: string
  // "300 ml"
  to: string
}

export type ProductUnitsProps = {
  conversions: ReadonlyArray<ProductUnitConversion>
  style?: ViewStyle
}

export function ProductUnits({ conversions, style }: ProductUnitsProps) {
  if (conversions.length === 0) {
    return (
      <EmptyState style={style}>
        <Text>No units or conversions yet.</Text>
      </EmptyState>
    )
  }
  return (
    <View
      accessibilityRole="list"
      accessibilityLabel="Units and conversions"
      style={[styles.list, style]}
    >
      {conversions.map((conversion, index) => (
        <View key={conversion.id} accessible style={[styles.row, index > 0 && styles.divider]}>
          <Text style={styles.from}>{conversion.from}</Text>
          <Text style={styles.to}>{`= ${conversion.to}`}</Text>
        </View>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  divider: { borderTopColor: semantics.border, borderTopWidth: 1 },
  from: {
    color: semantics.foreground,
    flexShrink: 1,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.sm,
  },
  list: {
    backgroundColor: semantics.inputBackground,
    borderColor: semantics.border,
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
  },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
    minHeight: 44,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  to: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
    fontVariant: ["tabular-nums"],
  },
})
