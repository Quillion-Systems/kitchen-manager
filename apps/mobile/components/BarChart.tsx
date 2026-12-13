import {
  fontSizes,
  letterSpacings,
  mobileFonts,
  primitives,
  semantics,
} from "@kitchen-manager/design-tokens"
import { useState } from "react"
import { StyleSheet, Text, View, type ViewStyle } from "react-native"
import Svg, { Line } from "react-native-svg"
import { SegmentedControl } from "./SegmentedControl"

// RN mirror of apps/web/src/components/bar-chart.tsx — a weekly bar chart
// with a big total and a SegmentedControl to switch series. Bars are plain
// Views; only the dashed gridlines use SVG, because iOS ignores borderStyle
// "dashed" on a single-side border.

export type BarChartDatum = {
  label: string
  value: number
  closedLabel?: string
}

export type BarChartSeries = {
  key: string
  label: string
  unitCaption: string
  data: ReadonlyArray<BarChartDatum>
}

export type BarChartProps = {
  eyebrow?: string
  series: ReadonlyArray<BarChartSeries>
  defaultSeriesKey?: string
  style?: ViewStyle
}

const PLOT_HEIGHT = 224

export function BarChart({
  eyebrow = "Bar chart · Kitchen activity",
  series,
  defaultSeriesKey,
  style,
}: BarChartProps) {
  const [activeKey, setActiveKey] = useState(defaultSeriesKey ?? series[0]?.key ?? "")
  const activeSeries = series.find((s) => s.key === activeKey) ?? series[0]
  if (!activeSeries) return null

  const total = activeSeries.data.reduce((sum, item) => sum + item.value, 0)
  const maxVal = Math.max(1, ...activeSeries.data.map((item) => item.value))

  return (
    <View style={[styles.card, style]}>
      {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}

      <View style={styles.summary}>
        <View style={styles.totalBlock}>
          <Text style={styles.total}>{total.toLocaleString()}</Text>
          <Text style={styles.caption}>{activeSeries.unitCaption}</Text>
        </View>

        {series.length > 1 ? (
          <SegmentedControl
            value={activeSeries.key}
            onValueChange={setActiveKey}
            options={series.map((s) => ({ value: s.key, label: s.label }))}
          />
        ) : null}
      </View>

      <View style={styles.plot}>
        <Svg
          style={StyleSheet.absoluteFill}
          width="100%"
          height="100%"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          {["33.33%", "66.67%"].map((y) => (
            <Line
              key={y}
              x1="0"
              x2="100%"
              y1={y}
              y2={y}
              stroke={semantics.border}
              strokeWidth={1}
              strokeDasharray="4 4"
            />
          ))}
        </Svg>

        <View style={styles.bars}>
          {activeSeries.data.map((bar) => {
            const isPeak = bar.value > 0 && bar.value === maxVal
            const heightPct = bar.value > 0 ? Math.round((bar.value / maxVal) * 82) : 0
            return (
              <View
                key={bar.label}
                accessible
                accessibilityLabel={`${bar.label}, ${
                  bar.value > 0 ? bar.value : (bar.closedLabel ?? "0")
                }`}
                style={styles.column}
              >
                {/* Web swaps "—" for closedLabel from the sm breakpoint up;
                    phone columns are too narrow, so always use the dash. The
                    full closedLabel is still read by screen readers. */}
                <Text style={styles.value} numberOfLines={1}>
                  {bar.value > 0 ? bar.value : "—"}
                </Text>
                <View
                  style={[
                    styles.bar,
                    { height: `${heightPct}%` },
                    isPeak ? styles.barPeak : styles.barRegular,
                  ]}
                />
              </View>
            )
          })}
        </View>
      </View>

      <View
        style={styles.labels}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {activeSeries.data.map((bar) => (
          <Text key={bar.label} style={styles.label}>
            {bar.label}
          </Text>
        ))}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: semantics.surface,
    borderColor: semantics.border,
    borderRadius: 24,
    borderWidth: 1,
    gap: 16,
    padding: 20,
    width: "100%",
  },
  eyebrow: {
    color: primitives.forest[700],
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.xs,
    // letterSpacing is dp in RN, so the design's 0.06em is scaled by size.
    letterSpacing: fontSizes.xs * 0.06,
    textTransform: "uppercase",
  },
  summary: {
    alignItems: "flex-end",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    justifyContent: "space-between",
  },
  totalBlock: { gap: 2 },
  total: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes["3xl"],
    fontVariant: ["tabular-nums"],
    letterSpacing: fontSizes["3xl"] * letterSpacings.tight,
  },
  caption: {
    color: primitives.forest[700],
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.xs,
  },
  plot: {
    borderBottomColor: semantics.input,
    borderBottomWidth: 1.5,
    height: PLOT_HEIGHT,
    position: "relative",
  },
  bars: {
    bottom: 0,
    flexDirection: "row",
    gap: 6,
    left: 0,
    position: "absolute",
    right: 0,
    top: 0,
  },
  column: {
    alignItems: "center",
    flex: 1,
    gap: 6,
    height: "100%",
    justifyContent: "flex-end",
  },
  value: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes["2xs"],
    fontVariant: ["tabular-nums"],
  },
  bar: {
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 4,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    maxWidth: 56,
    width: "100%",
  },
  barPeak: { backgroundColor: semantics.accent },
  barRegular: { backgroundColor: semantics.primary },
  labels: { flexDirection: "row", gap: 6, marginTop: -8 },
  label: {
    color: primitives.forest[700],
    flex: 1,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.xs,
    fontVariant: ["tabular-nums"],
    textAlign: "center",
  },
})
