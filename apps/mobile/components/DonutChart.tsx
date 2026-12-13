import { fontSizes, mobileFonts, primitives, semantics } from "@kitchen-manager/design-tokens"
import { StyleSheet, Text, View, type ViewStyle } from "react-native"
import Svg, { Circle } from "react-native-svg"

// RN mirror of apps/web/src/components/donut-chart.tsx. Web paints a
// conic-gradient, which RN has no equivalent for, so each slice is an SVG
// circle stroke: a dash the slice's length, offset by the slices before it.
// Same geometry as web: a 176pt ring with a 112pt hole.

export type DonutSliceTone = "primary" | "sage" | "accent" | "soft"

export type DonutChartSlice = {
  id: string
  label: string
  value: number
  tone?: DonutSliceTone
}

export type DonutChartProps = {
  eyebrow?: string
  centerValue: string
  centerCaption: string
  slices: ReadonlyArray<DonutChartSlice>
  style?: ViewStyle
}

const TONE_COLOR: Record<DonutSliceTone, string> = {
  primary: semantics.primary,
  sage: primitives.forest[400],
  accent: semantics.accent,
  soft: semantics.soft,
}

const DEFAULT_TONES: ReadonlyArray<DonutSliceTone> = ["primary", "sage", "accent", "soft"]

const SIZE = 176
const HOLE = 112
const STROKE = (SIZE - HOLE) / 2
const RADIUS = (SIZE - STROKE) / 2
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

function toneFor(slice: DonutChartSlice, idx: number): DonutSliceTone {
  return slice.tone ?? DEFAULT_TONES[idx % DEFAULT_TONES.length] ?? "primary"
}

export function DonutChart({
  eyebrow = "Donut · Pantry by location",
  centerValue,
  centerCaption,
  slices,
  style,
}: DonutChartProps) {
  const total = Math.max(
    1,
    slices.reduce((sum, slice) => sum + Math.max(0, slice.value), 0),
  )

  let cursor = 0
  const arcs = slices.map((slice, idx) => {
    const length = (Math.max(0, slice.value) / total) * CIRCUMFERENCE
    const start = cursor
    cursor += length
    return { id: slice.id, color: TONE_COLOR[toneFor(slice, idx)], length, start }
  })

  return (
    <View style={[styles.card, style]}>
      {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}

      <View style={styles.chartRow}>
        <View
          accessible
          accessibilityRole="image"
          accessibilityLabel={`${eyebrow}: ${centerValue} ${centerCaption}`}
          style={styles.chart}
        >
          {/* Rotated -90° so the first slice starts at 12 o'clock, as the
              conic-gradient does on web. */}
          <Svg width={SIZE} height={SIZE} style={styles.ring}>
            {arcs.map((arc) =>
              arc.length > 0 ? (
                <Circle
                  key={arc.id}
                  cx={SIZE / 2}
                  cy={SIZE / 2}
                  r={RADIUS}
                  fill="none"
                  stroke={arc.color}
                  strokeWidth={STROKE}
                  strokeDasharray={`${arc.length} ${CIRCUMFERENCE}`}
                  strokeDashoffset={-arc.start}
                />
              ) : null,
            )}
          </Svg>
          <View style={styles.center}>
            <Text style={styles.centerValue}>{centerValue}</Text>
            <Text style={styles.centerCaption}>{centerCaption}</Text>
          </View>
        </View>
      </View>

      <View accessibilityRole="list" style={styles.legend}>
        {slices.map((slice, idx) => {
          const pct = Math.round((Math.max(0, slice.value) / total) * 100)
          return (
            <View
              key={slice.id}
              accessible
              accessibilityLabel={`${slice.label}, ${pct}%`}
              style={styles.legendRow}
            >
              <View style={[styles.swatch, { backgroundColor: TONE_COLOR[toneFor(slice, idx)] }]} />
              <Text style={styles.legendLabel} numberOfLines={1}>
                {slice.label}
              </Text>
              <Text style={styles.legendPct}>{pct}%</Text>
            </View>
          )
        })}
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
  chartRow: { alignItems: "center", paddingVertical: 8 },
  chart: {
    alignItems: "center",
    height: SIZE,
    justifyContent: "center",
    width: SIZE,
  },
  ring: { position: "absolute", transform: [{ rotate: "-90deg" }] },
  center: {
    alignItems: "center",
    gap: 2,
    height: HOLE,
    justifyContent: "center",
    width: HOLE,
  },
  centerValue: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes.lg,
    fontVariant: ["tabular-nums"],
  },
  centerCaption: {
    color: primitives.forest[700],
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.xs,
    textAlign: "center",
  },
  legend: { gap: 10 },
  legendRow: { alignItems: "center", flexDirection: "row", gap: 10 },
  swatch: { borderRadius: 2, flexShrink: 0, height: 12, width: 12 },
  legendLabel: {
    color: semantics.foreground,
    flex: 1,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
    minWidth: 0,
  },
  legendPct: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.sm,
    fontVariant: ["tabular-nums"],
  },
})
