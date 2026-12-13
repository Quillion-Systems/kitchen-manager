import { fontSizes, mobileFonts, primitives, semantics } from "@kitchen-manager/design-tokens"
import { Play } from "lucide-react-native"
import { Image, Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native"
import { Badge } from "./Badge"
import { Button } from "./Button"

// RN mirror of apps/web/src/components/recipe-card.tsx — a recipe teaser card
// (photo, title, prep/cook/servings facts, two actions) plus MediaRow, a
// tappable video row. Not to be confused with RecipeView, the full recipe.

export type RecipeCardProps = {
  eyebrow?: string
  title: string
  tagLabel?: string
  prepTime: string
  cookTime: string
  yieldLabel: string
  imageUrl?: string
  imageCaption?: string
  primaryActionLabel?: string
  onPrimaryAction?: () => void
  secondaryActionLabel?: string
  onSecondaryAction?: () => void
  style?: ViewStyle
}

export function RecipeCard({
  eyebrow = "Dinner · Weeknight",
  title,
  tagLabel = "✱ All in pantry",
  prepTime,
  cookTime,
  yieldLabel,
  imageUrl,
  imageCaption = "recipe photo",
  primaryActionLabel = "Cook now",
  onPrimaryAction,
  secondaryActionLabel = "Plan",
  onSecondaryAction,
  style,
}: RecipeCardProps) {
  return (
    <View style={[styles.card, style]}>
      <View style={styles.media}>
        {imageUrl ? (
          <Image
            source={{ uri: imageUrl }}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
          />
        ) : null}
        <View style={styles.caption}>
          <Text style={styles.captionText}>{imageCaption}</Text>
        </View>
        {tagLabel ? <Badge variant="primary">{tagLabel}</Badge> : null}
      </View>

      <View style={styles.body}>
        {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>

        <View style={styles.facts}>
          <Fact label="Prep" value={prepTime} />
          <Fact label="Cook" value={cookTime} />
          <Fact label="Servings" value={yieldLabel} />
        </View>

        <View style={styles.actions}>
          {/* Web stretches the primary button with flex-1; RN Button has no
              style prop, so a flex wrapper does the stretching. */}
          <View style={styles.primaryAction}>
            <Button variant="primary" size="md" onPress={onPrimaryAction}>
              <Text style={styles.primaryLabel}>{primaryActionLabel}</Text>
            </Button>
          </View>
          {secondaryActionLabel ? (
            <Button variant="white" size="md" onPress={onSecondaryAction}>
              <Text style={styles.secondaryLabel}>{secondaryActionLabel}</Text>
            </Button>
          ) : null}
        </View>
      </View>
    </View>
  )
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.fact} accessible accessibilityLabel={`${label}, ${value}`}>
      <Text style={styles.factLabel}>{label}</Text>
      <Text style={styles.factValue}>{value}</Text>
    </View>
  )
}

export type MediaRowProps = {
  title: string
  subtitle: string
  thumbnailUrl?: string
  onPlay?: () => void
  style?: ViewStyle
}

export function MediaRow({ title, subtitle, thumbnailUrl, onPlay, style }: MediaRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Play ${title}`}
      accessibilityHint={subtitle}
      onPress={onPlay}
      style={({ pressed }) => [styles.mediaRow, pressed && styles.mediaRowPressed, style]}
    >
      <View style={styles.thumb}>
        {thumbnailUrl ? (
          <Image
            source={{ uri: thumbnailUrl }}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
          />
        ) : null}
        <View style={styles.playBadge}>
          {/* Nudged right like web's ml-0.5: a triangle looks off-centre. */}
          <Play
            size={14}
            color={semantics.primary}
            fill={semantics.primary}
            style={styles.playIcon}
          />
        </View>
      </View>
      <View style={styles.mediaText}>
        <Text style={styles.mediaTitle} numberOfLines={1}>
          {title}
        </Text>
        <Text style={styles.mediaSubtitle} numberOfLines={1}>
          {subtitle}
        </Text>
      </View>
    </Pressable>
  )
}

const eyebrowText = {
  color: primitives.forest[700],
  fontFamily: mobileFonts.sansRegular,
  fontSize: fontSizes["2xs"],
} as const

const styles = StyleSheet.create({
  card: {
    backgroundColor: semantics.surface,
    borderColor: semantics.border,
    borderRadius: 24,
    borderWidth: 1,
    overflow: "hidden",
    width: "100%",
  },
  media: {
    alignItems: "flex-start",
    backgroundColor: semantics.soft,
    flexDirection: "row",
    height: 192,
    justifyContent: "space-between",
    padding: 14,
  },
  caption: {
    backgroundColor: semantics.background,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  captionText: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes["2xs"],
    fontVariant: ["tabular-nums"],
  },
  body: { gap: 12, padding: 20 },
  eyebrow: {
    ...eyebrowText,
    fontVariant: ["tabular-nums"],
    letterSpacing: fontSizes["2xs"] * 0.06,
    textTransform: "uppercase",
  },
  title: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes.xl,
    letterSpacing: fontSizes.xl * -0.025,
    lineHeight: fontSizes.xl * 1.25,
  },
  facts: {
    backgroundColor: semantics.background,
    borderRadius: 16,
    flexDirection: "row",
    gap: 8,
    padding: 12,
  },
  fact: { flex: 1, gap: 2 },
  factLabel: eyebrowText,
  factValue: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansMedium,
    fontSize: fontSizes.sm,
    fontVariant: ["tabular-nums"],
  },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  primaryAction: { flex: 1 },
  primaryLabel: {
    color: semantics.accent,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.sm,
  },
  secondaryLabel: {
    color: semantics.primary,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.sm,
  },
  mediaRow: {
    alignItems: "center",
    backgroundColor: semantics.surface,
    borderColor: semantics.border,
    borderRadius: 24,
    borderWidth: 1,
    flexDirection: "row",
    gap: 14,
    padding: 10,
    width: "100%",
  },
  mediaRowPressed: { backgroundColor: semantics.background },
  thumb: {
    alignItems: "center",
    backgroundColor: primitives.forest[400],
    borderRadius: 16,
    flexShrink: 0,
    height: 72,
    justifyContent: "center",
    overflow: "hidden",
    width: 96,
  },
  playBadge: {
    alignItems: "center",
    backgroundColor: semantics.surface,
    borderRadius: 999,
    height: 32,
    justifyContent: "center",
    width: 32,
  },
  playIcon: { marginLeft: 2 },
  mediaText: { flex: 1, gap: 2, minWidth: 0, paddingRight: 8 },
  mediaTitle: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.sm,
  },
  mediaSubtitle: {
    color: primitives.forest[700],
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.xs,
    fontVariant: ["tabular-nums"],
  },
})
