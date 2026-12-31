import { fontSizes, mobileFonts, semantics } from "@kitchen-manager/design-tokens"
import { SlidersHorizontal } from "lucide-react-native"
import { useState } from "react"
import { StyleSheet, Text, View } from "react-native"
import { Button } from "./Button"
import { Checkbox } from "./Checkbox"
import { IconButton, iconButtonIconColor } from "./IconButton"
import { SegmentedControl } from "./SegmentedControl"
import { Sheet } from "./Sheet"

// RN mirror of apps/web/src/components/product-filters.tsx — sort order and
// filters for the pantry, in a sheet behind one button. Places and tags are
// checkboxes: pick several to see what has any of them.

export type ProductSort = "name" | "tags" | "place" | "stock" | "expiry" | "newest"

const SORT_OPTIONS: { value: ProductSort; label: string }[] = [
  { value: "name", label: "Name" },
  { value: "place", label: "Place" },
  { value: "expiry", label: "Expiry" },
  { value: "newest", label: "Newest" },
]

export type ProductTagOption = {
  name: string
  // How many products have it.
  count: number
}

export type ProductFiltersProps = {
  sort: ProductSort
  onSortChange: (sort: ProductSort) => void
  tags: ReadonlyArray<ProductTagOption>
  selectedTags: ReadonlyArray<string>
  onToggleTag: (tag: string) => void
  // Where things are kept, and "Out" for what isn't there.
  places: ReadonlyArray<ProductTagOption>
  selectedPlaces: ReadonlyArray<string>
  onTogglePlace: (place: string) => void
  // Clears the places and the tags.
  onClear: () => void
  resultCount: number
}

export function ProductFilters({
  sort,
  onSortChange,
  tags,
  selectedTags,
  onToggleTag,
  places,
  selectedPlaces,
  onTogglePlace,
  onClear,
  resultCount,
}: ProductFiltersProps) {
  const [open, setOpen] = useState(false)
  const active = selectedTags.length + selectedPlaces.length
  const variant = active ? "primary" : "white"
  const close = () => setOpen(false)

  return (
    <>
      <IconButton
        variant={variant}
        accessibilityLabel={
          active
            ? `Filter and sort, ${active} ${active === 1 ? "filter" : "filters"} on`
            : "Filter and sort"
        }
        onPress={() => setOpen(true)}
      >
        <SlidersHorizontal size={20} color={iconButtonIconColor[variant]} strokeWidth={2} />
      </IconButton>
      <Sheet
        open={open}
        title="Filter and sort"
        onClose={close}
        footer={
          <Button onPress={close}>
            {`Show ${resultCount} ${resultCount === 1 ? "item" : "items"}`}
          </Button>
        }
      >
        <View style={styles.group}>
          <Text accessibilityRole="header" style={styles.heading}>
            Sort by
          </Text>
          <SegmentedControl value={sort} onValueChange={onSortChange} options={SORT_OPTIONS} />
        </View>
        <View style={styles.line}>
          <Text accessibilityRole="header" style={styles.heading}>
            Where it's kept
          </Text>
          {active ? (
            <Button variant="ghost" size="sm" onPress={onClear}>
              Clear
            </Button>
          ) : null}
        </View>
        <Options options={places} selected={selectedPlaces} onToggle={onTogglePlace} />
        <View style={styles.line}>
          <Text accessibilityRole="header" style={styles.heading}>
            Tags
          </Text>
        </View>
        {tags.length ? (
          <Options options={tags} selected={selectedTags} onToggle={onToggleTag} />
        ) : (
          <Text style={styles.quiet}>Tags you give your food show up here.</Text>
        )}
      </Sheet>
    </>
  )
}

function Options({
  options,
  selected,
  onToggle,
}: {
  options: ReadonlyArray<ProductTagOption>
  selected: ReadonlyArray<string>
  onToggle: (name: string) => void
}) {
  return options.map(({ name, count }) => (
    <Checkbox
      key={name}
      checked={selected.includes(name)}
      onCheckedChange={() => onToggle(name)}
      accessibilityLabel={`${name}, ${count}`}
      style={styles.option}
    >
      <Text style={styles.name}>{name}</Text>
      <Text style={styles.quiet}>{count}</Text>
    </Checkbox>
  ))
}

const styles = StyleSheet.create({
  group: { gap: 8 },
  heading: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.sm,
  },
  line: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 12,
    minHeight: 36,
  },
  name: {
    color: semantics.foreground,
    flex: 1,
    fontFamily: mobileFonts.sansMedium,
    fontSize: fontSizes.sm,
  },
  option: { minHeight: 44 },
  quiet: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
    fontVariant: ["tabular-nums"],
  },
})
