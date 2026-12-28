import { fontSizes, mobileFonts, primitives, semantics } from "@kitchen-manager/design-tokens"
import { PencilLine } from "lucide-react-native"
import { useState } from "react"
import { Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native"
import { ActionMenu, type ActionMenuItem } from "./ActionMenu"
import { Badge } from "./Badge"
import { Dialog } from "./Dialog"
import { ProductImage } from "./ProductImage"

// RN mirror of apps/web/src/components/product-header.tsx — the top of a product
// page: brand, name, tags and barcode, with edit and delete. Long names step
// down a size and wrap, and extra tags fold behind "+4 more". Delete asks first,
// and says what happens to recipes and meal plans.

export type ProductHeaderProps = {
  name: string
  brand?: string | null
  barcode?: string | null
  isNonFood?: boolean
  tags?: ReadonlyArray<string>
  imageUrl?: string | null
  // Shows the picture beside the name, or an icon when there isn't one.
  showImage?: boolean
  onEdit?: () => void
  onEditUnits?: () => void
  onDelete?: () => void
  style?: ViewStyle
}

const TAG_LIMIT = 5
const LONG_NAME = 48

export function ProductHeader({
  name,
  brand,
  barcode,
  isNonFood = false,
  tags = [],
  imageUrl,
  showImage = false,
  onEdit,
  onEditUnits,
  onDelete,
  style,
}: ProductHeaderProps) {
  const [allTags, setAllTags] = useState(false)
  const [confirming, setConfirming] = useState(false)

  const shown = allTags ? tags : tags.slice(0, TAG_LIMIT)
  const hidden = tags.length - TAG_LIMIT
  const bare = !brand && !barcode && !isNonFood && tags.length === 0

  const menu: ActionMenuItem[] = []
  if (onEditUnits) menu.push({ label: "Edit units", onSelect: onEditUnits })
  if (onDelete) {
    if (menu.length) menu.push({ type: "divider" })
    menu.push({ label: "Delete product", destructive: true, onSelect: () => setConfirming(true) })
  }

  return (
    <View style={[styles.header, style]}>
      {showImage ? (
        <ProductImage size="lg" src={imageUrl} tags={tags} isNonFood={isNonFood} />
      ) : null}
      <View style={styles.text}>
        {brand ? <Text style={styles.brand}>{brand}</Text> : null}
        <Text
          accessibilityRole="header"
          style={[styles.name, name.length > LONG_NAME && styles.nameLong]}
        >
          {name}
        </Text>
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
                <Text style={styles.moreTagsLabel}>
                  {allTags ? "Show fewer" : `+${hidden} more`}
                </Text>
              </Pressable>
            ) : null}
            {barcode ? <Text style={styles.barcode}>{barcode}</Text> : null}
          </View>
        )}
      </View>

      <View style={styles.actions}>
        {onEdit ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Edit ${name}`}
            onPress={onEdit}
            style={({ pressed }) => [styles.edit, pressed && styles.editPressed]}
          >
            <PencilLine size={16} color={semantics.foreground} />
          </Pressable>
        ) : null}
        {menu.length ? <ActionMenu label="Product options" items={menu} /> : null}
      </View>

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
  actions: { alignItems: "center", flexDirection: "row", flexShrink: 0, gap: 8 },
  addDetails: { alignSelf: "flex-start", justifyContent: "center", minHeight: 44 },
  addDetailsLabel: {
    color: semantics.primary,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.sm,
    textDecorationLine: "underline",
  },
  barcode: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.xs,
    fontVariant: ["tabular-nums"],
  },
  brand: {
    color: primitives.forest[700],
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.sm,
  },
  edit: {
    alignItems: "center",
    backgroundColor: semantics.inputBackground,
    borderColor: semantics.border,
    borderRadius: 999,
    borderWidth: 1.5,
    height: 44,
    justifyContent: "center",
    width: 44,
  },
  editPressed: { borderColor: semantics.primary },
  header: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
  },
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
    fontSize: fontSizes["3xl"],
  },
  nameLong: { fontSize: fontSizes.xl },
  text: { flex: 1, gap: 8, minWidth: 0 },
})
