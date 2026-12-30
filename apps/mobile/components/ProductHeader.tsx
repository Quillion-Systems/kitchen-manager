import { fontSizes, mobileFonts, primitives, semantics } from "@kitchen-manager/design-tokens"
import { useState } from "react"
import { Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native"
import { ActionMenu, type ActionMenuItem } from "./ActionMenu"
import { InBar, useInBar } from "./ActionSlot"
import { Badge } from "./Badge"
import { Dialog } from "./Dialog"
import { ProductImage } from "./ProductImage"

// RN mirror of apps/web/src/components/product-header.tsx — the top of a product
// page: brand, name and tags, with edit and delete in one menu. Long names step
// down a size and wrap, and extra tags fold behind "+4 more". Delete asks first,
// and says what happens to recipes and meal plans.

export type ProductHeaderProps = {
  name: string
  brand?: string | null
  isNonFood?: boolean
  tags?: ReadonlyArray<string>
  imageUrl?: string | null
  // Shows the picture beside the name, or an icon when there isn't one.
  showImage?: boolean
  onEdit?: () => void
  onDelete?: () => void
  // Keeps the picture small at every width, for a Drawer.
  compact?: boolean
  style?: ViewStyle
}

const TAG_LIMIT = 5
const LONG_NAME = 48

export function ProductHeader({
  name,
  brand,
  isNonFood = false,
  tags = [],
  imageUrl,
  showImage = false,
  onEdit,
  onDelete,
  compact = false,
  style,
}: ProductHeaderProps) {
  const [allTags, setAllTags] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const inBar = useInBar()

  const shown = allTags ? tags : tags.slice(0, TAG_LIMIT)
  const hidden = tags.length - TAG_LIMIT
  const bare = !brand && !isNonFood && tags.length === 0

  const menu: ActionMenuItem[] = []
  if (onEdit) menu.push({ label: "Edit", onSelect: onEdit })
  if (onDelete) {
    if (menu.length) menu.push({ type: "divider" })
    menu.push({ label: "Delete", destructive: true, onSelect: () => setConfirming(true) })
  }

  const info = (
    <>
      {bare ? (
        onEdit ? (
          <Pressable accessibilityRole="button" onPress={onEdit} style={styles.addDetails}>
            <Text style={styles.addDetailsLabel}>Add brand, tags and details</Text>
          </Pressable>
        ) : null
      ) : (
        <View style={styles.meta}>
          {isNonFood ? (
            <Badge variant="neutral">
              <Text>Non-food</Text>
            </Badge>
          ) : null}
          {shown.map((tag) => (
            <Badge key={tag} variant="soft">
              {tag}
            </Badge>
          ))}
          {hidden > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: allTags }}
              hitSlop={8}
              onPress={() => setAllTags((open) => !open)}
              style={styles.moreTags}
            >
              <Text style={styles.moreTagsLabel}>{allTags ? "Show fewer" : `+${hidden} more`}</Text>
            </Pressable>
          ) : null}
        </View>
      )}
    </>
  )

  return (
    <View style={[styles.header, inBar && styles.headerInBar, style]}>
      {showImage ? (
        <ProductImage size={compact ? 64 : "lg"} src={imageUrl} tags={tags} isNonFood={isNonFood} />
      ) : null}
      <View style={styles.text}>
        {brand ? <Text style={styles.brand}>{brand}</Text> : null}
        <Text
          accessibilityRole="header"
          style={[styles.name, name.length > LONG_NAME && styles.nameLong]}
        >
          {name}
        </Text>
        {inBar ? null : info}
      </View>

      <InBar>{menu.length ? <ActionMenu label="Product options" items={menu} /> : null}</InBar>

      {/* On a line of its own, as wide as the page. */}
      {inBar ? <View style={styles.wide}>{info}</View> : null}

      <Dialog
        mode="modal"
        open={confirming}
        title={`Delete ${name}?`}
        description="Past recipes and meal plan entries stay readable. They'll show the old name as plain text."
        cancelLabel="Keep product"
        confirmLabel="Delete product"
        onClose={() => setConfirming(false)}
        onConfirm={() => {
          setConfirming(false)
          onDelete?.()
        }}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  addDetails: { alignSelf: "flex-start", justifyContent: "center", minHeight: 44 },
  addDetailsLabel: {
    color: semantics.primary,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.sm,
    textDecorationLine: "underline",
  },
  brand: {
    color: primitives.forest[700],
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.sm,
  },
  header: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
  },
  headerInBar: { alignItems: "center", flexWrap: "wrap", rowGap: 16 },
  meta: { alignItems: "center", flexDirection: "row", flexWrap: "wrap", gap: 6 },
  moreTags: { justifyContent: "center", minHeight: 28, paddingHorizontal: 8 },
  moreTagsLabel: {
    color: semantics.primary,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.xs,
    textDecorationLine: "underline",
  },
  name: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes["2xl"],
  },
  nameLong: { fontSize: fontSizes.lg },
  text: { flex: 1, gap: 4, minWidth: 0 },
  wide: { width: "100%" },
})
