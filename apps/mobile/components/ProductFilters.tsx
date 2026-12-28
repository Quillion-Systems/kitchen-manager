import { fontSizes, mobileFonts, semantics } from "@kitchen-manager/design-tokens"
import { SlidersHorizontal, X } from "lucide-react-native"
import { useState } from "react"
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { Button } from "./Button"
import { Chip } from "./Chip"
import { IconButton, iconButtonIconColor } from "./IconButton"
import { SegmentedControl } from "./SegmentedControl"

// RN mirror of apps/web/src/components/product-filters.tsx — sort order and tag
// filter for the product list, in a bottom sheet behind one button. Picking
// several tags narrows to products that have all of them, so tags that would
// leave nothing are disabled.

export type ProductSort = "name" | "expiry" | "newest"

const SORT_OPTIONS: { value: ProductSort; label: string }[] = [
  { value: "name", label: "Name" },
  { value: "expiry", label: "Expiry" },
  { value: "newest", label: "Newest" },
]

export type ProductTagOption = {
  name: string
  // How many of the products shown right now have it.
  count: number
}

export type ProductFiltersProps = {
  sort: ProductSort
  onSortChange: (sort: ProductSort) => void
  tags: ReadonlyArray<ProductTagOption>
  selectedTags: ReadonlyArray<string>
  onToggleTag: (tag: string) => void
  onClearTags: () => void
  resultCount: number
}

export function ProductFilters({
  sort,
  onSortChange,
  tags,
  selectedTags,
  onToggleTag,
  onClearTags,
  resultCount,
}: ProductFiltersProps) {
  const [open, setOpen] = useState(false)
  const insets = useSafeAreaInsets()
  const active = selectedTags.length
  const variant = active ? "primary" : "white"
  const close = () => setOpen(false)

  return (
    <>
      <IconButton
        variant={variant}
        accessibilityLabel={
          active
            ? `Filter and sort, ${active} ${active === 1 ? "tag" : "tags"} on`
            : "Filter and sort"
        }
        onPress={() => setOpen(true)}
      >
        <SlidersHorizontal size={20} color={iconButtonIconColor[variant]} strokeWidth={2} />
      </IconButton>
      <Modal
        visible={open}
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        animationType="fade"
        onRequestClose={close}
      >
        <View style={[styles.backdrop, { paddingBottom: 8 + insets.bottom }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close filters"
            onPress={close}
            style={StyleSheet.absoluteFill}
          />
          <View accessibilityViewIsModal accessibilityLabel="Filter and sort" style={styles.sheet}>
            <View style={styles.group}>
              <Text accessibilityRole="header" style={styles.heading}>
                Sort by
              </Text>
              <SegmentedControl value={sort} onValueChange={onSortChange} options={SORT_OPTIONS} />
            </View>
            <View style={[styles.group, styles.tagGroup]}>
              <View style={styles.tagHeader}>
                <Text accessibilityRole="header" style={styles.heading}>
                  Tags
                </Text>
                {active ? (
                  <Button variant="ghost" size="sm" onPress={onClearTags}>
                    Clear
                  </Button>
                ) : null}
              </View>
              {tags.length ? (
                <ScrollView style={styles.tagScroll} contentContainerStyle={styles.tags}>
                  {tags.map(({ name, count }) => {
                    const selected = selectedTags.includes(name)
                    const label = `${name} ${count}`
                    return (
                      <Chip
                        key={name}
                        selected={selected}
                        disabled={!selected && count === 0}
                        onToggle={() => onToggleTag(name)}
                      >
                        {label}
                      </Chip>
                    )
                  })}
                </ScrollView>
              ) : (
                <Text style={styles.empty}>Tags you give to products show up here.</Text>
              )}
            </View>
            <Button onPress={close}>
              {`Show ${resultCount} ${resultCount === 1 ? "product" : "products"}`}
            </Button>
          </View>
        </View>
      </Modal>
    </>
  )
}

// The tags being filtered by, each with a way to drop it.
export function ActiveProductTags({
  tags,
  onRemove,
}: {
  tags: ReadonlyArray<string>
  onRemove: (tag: string) => void
}) {
  return tags.map((tag) => (
    <Pressable
      key={tag}
      accessibilityRole="button"
      accessibilityLabel={`Remove ${tag} filter`}
      onPress={() => onRemove(tag)}
      style={({ pressed }) => [styles.active, pressed && styles.activePressed]}
    >
      <Text style={styles.activeLabel}>{tag}</Text>
      <X size={14} color={semantics.softForeground} strokeWidth={2} />
    </Pressable>
  ))
}

const styles = StyleSheet.create({
  active: {
    alignItems: "center",
    backgroundColor: semantics.soft,
    borderRadius: 999,
    flexDirection: "row",
    gap: 6,
    height: 44,
    paddingLeft: 16,
    paddingRight: 12,
  },
  activeLabel: {
    color: semantics.softForeground,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.sm,
  },
  activePressed: { opacity: 0.85 },
  backdrop: {
    backgroundColor: "rgba(19,36,26,0.5)",
    flex: 1,
    justifyContent: "flex-end",
    padding: 8,
  },
  empty: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
  },
  group: { gap: 8 },
  heading: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.sm,
  },
  sheet: {
    alignSelf: "center",
    backgroundColor: semantics.surface,
    borderRadius: 24,
    gap: 20,
    maxHeight: "80%",
    maxWidth: 448,
    padding: 20,
    width: "100%",
  },
  tagGroup: { flexShrink: 1 },
  tagHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 36,
  },
  tagScroll: { flexGrow: 0, flexShrink: 1 },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
})
