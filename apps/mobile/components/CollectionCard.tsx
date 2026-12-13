import { fontSizes, mobileFonts, primitives, semantics } from "@kitchen-manager/design-tokens"
import { Check, Plus } from "lucide-react-native"
import { Image, Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native"
import { Badge, type BadgeVariant } from "./Badge"
import { Button } from "./Button"

// RN mirror of apps/web/src/components/collection-card.tsx — three related
// cards: CollectionCard (a cookbook with pin + tag filter), PantryQuickAddList
// (use-soon items you can queue for the meal plan) and PlannedMealCard
// (tonight's dinner on the dark primary surface).
//
// Web's aria-pressed toggles become accessibilityRole "togglebutton" with
// accessibilityState.checked, which is how RN announces a pressed state.

export type CollectionTagOption = {
  value: string
  label: string
}

export type CollectionCardProps = {
  title: string
  subtitle: string
  imageUrl?: string
  imageLabel?: string
  statusLabel?: string
  statusVariant?: BadgeVariant
  pinned?: boolean
  onTogglePinned?: () => void
  tags?: ReadonlyArray<CollectionTagOption>
  selectedTag?: string
  onSelectTag?: (value: string) => void
  style?: ViewStyle
}

export function CollectionCard({
  title,
  subtitle,
  imageUrl,
  imageLabel = "cookbook cover",
  statusLabel = "6 cookable now",
  statusVariant = "success",
  pinned = false,
  onTogglePinned,
  tags = [],
  selectedTag,
  onSelectTag,
  style,
}: CollectionCardProps) {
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
          <Text style={styles.captionText}>{imageLabel}</Text>
        </View>
        {onTogglePinned ? (
          <Pressable
            accessibilityRole="togglebutton"
            accessibilityLabel={pinned ? `Unpin ${title}` : `Pin ${title}`}
            accessibilityState={{ checked: pinned }}
            onPress={onTogglePinned}
            style={({ pressed }) => [
              styles.pin,
              pinned ? styles.pinOn : styles.pinOff,
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.pinGlyph, pinned ? styles.pinGlyphOn : styles.pinGlyphOff]}>
              ✱
            </Text>
          </Pressable>
        ) : null}
      </View>

      <View style={styles.body}>
        <View style={styles.titleRow}>
          <Text style={styles.title} accessibilityRole="header">
            {title}
          </Text>
          {statusLabel ? (
            <Badge variant={statusVariant} dot>
              {statusLabel}
            </Badge>
          ) : null}
        </View>
        <Text style={styles.subtitle}>{subtitle}</Text>
        {tags.length > 0 ? (
          <View style={styles.tags}>
            {tags.map((tag) => {
              const active = tag.value === selectedTag
              return (
                <Pressable
                  key={tag.value}
                  accessibilityRole="togglebutton"
                  accessibilityState={{ checked: active }}
                  onPress={() => onSelectTag?.(tag.value)}
                  // The pill is ~28pt tall; pad the touch target toward 44.
                  hitSlop={8}
                  style={({ pressed }) => [
                    styles.tag,
                    active ? styles.tagOn : pressed ? styles.tagPressed : null,
                  ]}
                >
                  <Text style={[styles.tagText, active ? styles.tagTextOn : styles.tagTextOff]}>
                    {tag.label}
                  </Text>
                </Pressable>
              )
            })}
          </View>
        ) : null}
      </View>
    </View>
  )
}

export type PantryItemSuggestion = {
  id: string
  name: string
  note: string
  quantity: string
  imageUrl?: string
  added?: boolean
}

export type PantryQuickAddListProps = {
  eyebrow?: string
  items: ReadonlyArray<PantryItemSuggestion>
  onToggleItem?: (id: string) => void
  style?: ViewStyle
}

export function PantryQuickAddList({
  eyebrow = "Use soon · Add to meal plan",
  items,
  onToggleItem,
  style,
}: PantryQuickAddListProps) {
  return (
    <View style={[styles.quickList, style]}>
      {eyebrow ? <Text style={styles.quickEyebrow}>{eyebrow}</Text> : null}
      {items.map((item) => (
        <View key={item.id} style={styles.quickRow}>
          <View style={styles.quickThumb}>
            {item.imageUrl ? (
              <Image
                source={{ uri: item.imageUrl }}
                style={StyleSheet.absoluteFill}
                resizeMode="cover"
                accessibilityIgnoresInvertColors
              />
            ) : null}
          </View>
          <View style={styles.quickText}>
            <Text style={styles.quickName} numberOfLines={1}>
              {item.name}
            </Text>
            <Text style={styles.quickNote} numberOfLines={2}>
              {item.note}
            </Text>
            <Text style={styles.quickQty}>{item.quantity}</Text>
          </View>
          <Pressable
            accessibilityRole="togglebutton"
            accessibilityLabel={item.added ? `Remove ${item.name}` : `Queue ${item.name}`}
            accessibilityState={{ checked: !!item.added }}
            onPress={() => onToggleItem?.(item.id)}
            hitSlop={4}
            style={({ pressed }) => [
              styles.quickToggle,
              item.added ? styles.quickToggleOn : styles.quickToggleOff,
              pressed && !item.added && styles.quickTogglePressed,
            ]}
          >
            {item.added ? (
              <Check size={16} color={semantics.accent} strokeWidth={2.75} />
            ) : (
              <Plus size={20} color={semantics.accentForeground} />
            )}
          </Pressable>
        </View>
      ))}
    </View>
  )
}

export type PlannedMealCardProps = {
  eyebrow?: string
  slotLabel?: string
  title: string
  prepTime: string
  cookTime: string
  pantryMatch: string
  primaryActionLabel?: string
  onPrimaryAction?: () => void
  secondaryActionLabel?: string
  onSecondaryAction?: () => void
  style?: ViewStyle
}

export function PlannedMealCard({
  eyebrow = "Tonight’s dinner",
  slotLabel = "Thu · Dinner",
  title,
  prepTime,
  cookTime,
  pantryMatch,
  primaryActionLabel = "Start cooking",
  onPrimaryAction,
  secondaryActionLabel = "Swap recipe",
  onSecondaryAction,
  style,
}: PlannedMealCardProps) {
  return (
    <View style={[styles.planned, style]}>
      <View style={styles.plannedTop}>
        <Text style={styles.plannedEyebrow}>{eyebrow}</Text>
        {slotLabel ? <Text style={styles.plannedSlot}>{slotLabel}</Text> : null}
      </View>
      <Text style={styles.plannedTitle} accessibilityRole="header">
        {title}
      </Text>
      <View style={styles.plannedFacts}>
        <PlannedFact label="Prep" value={prepTime} />
        <PlannedFact label="Cook" value={cookTime} semibold />
        <PlannedFact label="Pantry" value={pantryMatch} />
      </View>
      <View style={styles.plannedActions}>
        {/* Web's flex-1 on the Button; RN Button has no style prop. */}
        <View style={styles.flex1}>
          <Button variant="accent" size="md" onPress={onPrimaryAction}>
            <Text style={styles.plannedPrimaryLabel}>{primaryActionLabel}</Text>
          </Button>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={onSecondaryAction}
          style={({ pressed }) => [
            styles.plannedSecondary,
            pressed && styles.plannedSecondaryPressed,
          ]}
        >
          <Text style={styles.plannedSecondaryLabel}>{secondaryActionLabel}</Text>
        </Pressable>
      </View>
    </View>
  )
}

function PlannedFact({
  label,
  value,
  semibold,
}: {
  label: string
  value: string
  semibold?: boolean
}) {
  return (
    <View style={styles.fact} accessible accessibilityLabel={`${label}, ${value}`}>
      <Text style={styles.factLabel}>{label}</Text>
      <Text style={[styles.factValue, semibold && styles.factValueSemibold]}>{value}</Text>
    </View>
  )
}

const uppercaseEyebrow = {
  fontFamily: mobileFonts.sansRegular,
  fontSize: fontSizes.xs,
  // letterSpacing is dp in RN, so the design's 0.06em is scaled by size.
  letterSpacing: fontSizes.xs * 0.06,
  textTransform: "uppercase",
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
    backgroundColor: primitives.forest[400],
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
  pin: {
    alignItems: "center",
    borderRadius: 999,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  pinOn: { backgroundColor: semantics.primary },
  pinOff: { backgroundColor: semantics.surface },
  pinGlyph: { fontFamily: mobileFonts.sansExtrabold, fontSize: fontSizes.lg },
  pinGlyphOn: { color: semantics.accent },
  pinGlyphOff: { color: primitives.forest[400] },
  pressed: { opacity: 0.85 },
  body: { gap: 10, padding: 20 },
  titleRow: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    justifyContent: "space-between",
  },
  title: {
    color: semantics.foreground,
    flexShrink: 1,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes.lg,
    letterSpacing: fontSizes.lg * -0.025,
  },
  subtitle: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
    fontVariant: ["tabular-nums"],
  },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 6, paddingTop: 2 },
  tag: {
    backgroundColor: "transparent",
    borderColor: semantics.primary,
    borderRadius: 999,
    borderWidth: 1.5,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  tagOn: { backgroundColor: semantics.primary },
  tagPressed: { backgroundColor: semantics.soft },
  tagText: { fontFamily: mobileFonts.sansSemibold, fontSize: fontSizes.xs },
  tagTextOn: { color: semantics.accent },
  tagTextOff: { color: semantics.primary },

  quickList: {
    backgroundColor: semantics.surface,
    borderColor: semantics.border,
    borderRadius: 24,
    borderWidth: 1,
    gap: 4,
    padding: 10,
    width: "100%",
  },
  quickEyebrow: {
    ...uppercaseEyebrow,
    color: primitives.forest[700],
    paddingBottom: 6,
    paddingHorizontal: 14,
    paddingTop: 12,
  },
  quickRow: {
    alignItems: "center",
    borderRadius: 20,
    flexDirection: "row",
    gap: 12,
    padding: 10,
  },
  quickThumb: {
    backgroundColor: semantics.soft,
    borderRadius: 16,
    flexShrink: 0,
    height: 56,
    overflow: "hidden",
    width: 56,
  },
  quickText: { flex: 1, gap: 2, minWidth: 0 },
  quickName: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.base,
  },
  quickNote: {
    color: primitives.forest[700],
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.xs,
    lineHeight: fontSizes.xs * 1.375,
  },
  quickQty: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansMedium,
    fontSize: fontSizes.sm,
    fontVariant: ["tabular-nums"],
  },
  quickToggle: {
    alignItems: "center",
    borderRadius: 999,
    flexShrink: 0,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  quickToggleOn: { backgroundColor: semantics.primary },
  quickToggleOff: { backgroundColor: semantics.accent },
  quickTogglePressed: { backgroundColor: primitives.lime[600] },

  planned: {
    backgroundColor: semantics.primary,
    borderRadius: 24,
    gap: 16,
    padding: 20,
    width: "100%",
  },
  plannedTop: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    justifyContent: "space-between",
  },
  plannedEyebrow: {
    ...uppercaseEyebrow,
    color: primitives.forest[400],
    fontVariant: ["tabular-nums"],
  },
  plannedSlot: {
    color: semantics.soft,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.xs,
    fontVariant: ["tabular-nums"],
  },
  plannedTitle: {
    color: primitives.cream[50],
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes.xl,
    letterSpacing: fontSizes.xl * -0.025,
  },
  plannedFacts: {
    backgroundColor: semantics.background,
    borderRadius: 20,
    flexDirection: "row",
    gap: 10,
    padding: 14,
  },
  fact: { flex: 1, gap: 2 },
  factLabel: {
    color: primitives.forest[700],
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes["2xs"],
  },
  factValue: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.sm,
    fontVariant: ["tabular-nums"],
  },
  factValueSemibold: { fontFamily: mobileFonts.sansSemibold },
  plannedActions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  flex1: { flex: 1 },
  plannedPrimaryLabel: {
    color: semantics.accentForeground,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.sm,
  },
  plannedSecondary: {
    alignItems: "center",
    backgroundColor: "transparent",
    borderColor: primitives.forest[700],
    borderRadius: 999,
    borderWidth: 1.5,
    flex: 1,
    height: 48,
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  plannedSecondaryPressed: { borderColor: semantics.soft },
  plannedSecondaryLabel: {
    color: primitives.cream[50],
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.sm,
  },
})
