import {
  fontSizes,
  letterSpacings,
  lineHeights,
  mobileFonts,
  primitives,
  semantics,
} from "@kitchen-manager/design-tokens"
import type { ReactNode } from "react"
import { StyleSheet, Text, type TextStyle, View, type ViewStyle } from "react-native"

// RN mirror of apps/web/src/components/stat-card.tsx — a compact dashboard
// stat tile with eyebrow label, prominent metric, and optional delta chip +
// caption. Three tones (dark / light / accent) match the Figma Stat card
// component set 1:1 with the web version.
//
// RN caveat: letterSpacing is in dp, not em, so the design's em values
// (-0.03em label, 0.06em eyebrow) are multiplied by their font size.

export type StatCardTone = "dark" | "light" | "accent"

export type StatCardProps = {
  tone?: StatCardTone
  label: ReactNode
  value: ReactNode
  // Omitting both `delta` and `caption` collapses the footer row entirely.
  // Pair them — a bare caption or bare chip reads as a missing piece.
  delta?: ReactNode
  caption?: ReactNode
  style?: ViewStyle
}

export function StatCard({ tone = "dark", label, value, delta, caption, style }: StatCardProps) {
  const palette = tonePalette[tone]
  const showFooter = delta !== undefined || caption !== undefined
  return (
    <View style={[styles.card, { backgroundColor: palette.cardBg }, palette.cardBorder, style]}>
      <Text style={[styles.label, { color: palette.labelColor }]}>{label}</Text>
      <Text style={[styles.value, { color: palette.valueColor }]}>{value}</Text>
      {showFooter ? (
        <View style={styles.footer}>
          {delta !== undefined ? (
            <View style={[styles.chip, { backgroundColor: palette.chipBg }]}>
              <Text style={[styles.chipText, { color: palette.chipColor }]}>{delta}</Text>
            </View>
          ) : null}
          {caption !== undefined ? (
            <Text style={[styles.caption, { color: palette.captionColor }]}>{caption}</Text>
          ) : null}
        </View>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    gap: 8,
    padding: 20,
    width: 260,
  },
  label: {
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes["2xs"],
    letterSpacing: fontSizes["2xs"] * 0.06,
    textTransform: "uppercase",
  },
  value: {
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes["4xl"],
    letterSpacing: fontSizes["4xl"] * letterSpacings.tighter,
    lineHeight: fontSizes["4xl"] * lineHeights.tight,
  },
  footer: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
  },
  chip: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  chipText: {
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.xs,
  },
  caption: {
    fontFamily: mobileFonts.sansRegular,
    fontSize: 13,
    lineHeight: 13 * 1.35,
  },
} satisfies Record<string, ViewStyle | TextStyle>)

type Palette = {
  cardBg: string
  cardBorder: ViewStyle
  labelColor: string
  valueColor: string
  chipBg: string
  chipColor: string
  captionColor: string
}

const tonePalette: Record<StatCardTone, Palette> = {
  // Dark tone — forest primary bg, lime value, muted eyebrow + caption.
  dark: {
    cardBg: semantics.primary,
    cardBorder: {},
    labelColor: primitives.forest[400],
    valueColor: semantics.accent,
    chipBg: semantics.accent,
    chipColor: semantics.foreground,
    captionColor: primitives.forest[200],
  },
  // Light tone — cream surface with a border, foreground value.
  light: {
    cardBg: semantics.surface,
    cardBorder: { borderColor: semantics.border, borderWidth: 1 },
    labelColor: primitives.forest[700],
    valueColor: semantics.foreground,
    chipBg: semantics.soft,
    chipColor: semantics.primary,
    captionColor: semantics.mutedForeground,
  },
  // Accent tone — lime bg, dark value, primary chip.
  accent: {
    cardBg: semantics.accent,
    cardBorder: {},
    labelColor: semantics.primary,
    valueColor: semantics.foreground,
    chipBg: semantics.primary,
    chipColor: semantics.accent,
    captionColor: semantics.foreground,
  },
}
