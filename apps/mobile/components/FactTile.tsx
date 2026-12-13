import { fontSizes, mobileFonts, primitives, semantics } from "@kitchen-manager/design-tokens"
import type { ReactNode } from "react"
import { StyleSheet, Text, View, type ViewStyle } from "react-native"

// RN mirror of apps/web/src/components/fact-tile.tsx — a small label + value
// tile ("PREP / 15 min"). The optional `action` slot sits on the right, e.g. a
// stepper for the servings tile. Unlike StatCard (a fixed-width dashboard
// metric) this stretches to fill its parent, so put it in a flex row/grid.
//
// RN has no <dl>/<dt>/<dd>; the label and value are grouped into one
// accessibility element so a screen reader reads "Prep, 15 min" together.
export type FactTileProps = {
  label: ReactNode
  value: ReactNode
  // Small leading icon inside the value, e.g. a clock for a duration. Size it
  // 16 and colour it semantics.mutedForeground to match web.
  icon?: ReactNode
  action?: ReactNode
  style?: ViewStyle
}

export function FactTile({ label, value, icon, action, style }: FactTileProps) {
  return (
    <View style={[styles.tile, style]}>
      <View style={styles.text} accessible>
        <Text style={styles.label}>{label}</Text>
        <View style={styles.valueRow}>
          {icon}
          <Text style={styles.value}>{value}</Text>
        </View>
      </View>
      {action ? <View style={styles.action}>{action}</View> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  tile: {
    alignItems: "center",
    backgroundColor: semantics.inputBackground,
    borderRadius: 16,
    flexDirection: "row",
    gap: 8,
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  text: { flexShrink: 1, gap: 2, minWidth: 0 },
  label: {
    color: primitives.forest[700],
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes["2xs"],
    // letterSpacing is dp in RN, so the design's 0.06em is scaled by size.
    letterSpacing: fontSizes["2xs"] * 0.06,
    textTransform: "uppercase",
  },
  valueRow: { alignItems: "center", flexDirection: "row", gap: 6 },
  value: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.sm,
    fontVariant: ["tabular-nums"],
  },
  action: { flexShrink: 0 },
})
