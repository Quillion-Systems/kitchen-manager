import { fontSizes, mobileFonts, semantics } from "@kitchen-manager/design-tokens"
import { Barcode, ChevronLeft, ChevronRight, Plus } from "lucide-react-native"
import { useEffect, useRef, useState } from "react"
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type ViewStyle,
} from "react-native"
import { Badge } from "./Badge"
import { Button } from "./Button"
import { Chip } from "./Chip"
import { IconButton, iconButtonIconColor } from "./IconButton"
import { ProductFilters, type ProductSort } from "./ProductFilters"
import { ProductImage } from "./ProductImage"
import { Expiry, SOON_DAYS } from "./ProductStock"
import { ProductsFirstRun } from "./ProductsFirstRun"
import { WIDE_LAYOUT_WIDTH } from "./ProductsLayout"
import { RemovableChip } from "./RemovableChip"
import { SearchBar } from "./SearchBar"
import { type TableColumn, TableHeader } from "./TableHeader"

// RN mirror of apps/web/src/components/product-list.tsx — the household's
// products. One box finds, filters by tag and adds.
//
// It scrolls by itself, so give it a bounded height and don't put it in a
// ScrollView. The box stays above it. On wide tablets rows lay their facts out
// in columns until a product opens beside the list (see ProductsLayout).
//
// The search, tags and sort live here, so keep the list mounted while products
// open and close.

export type ProductListItem = {
  id: string
  name: string
  brand?: string | null
  tags?: ReadonlyArray<string>
  imageUrl?: string | null
  isNonFood?: boolean
  // "4½ jars"; null when there's none on hand.
  onHand?: string | null
  // The soonest expiry among its lots.
  expires?: { date: string; daysLeft: number } | null
  // ISO timestamp, for the "Newest" order.
  addedAt?: string | null
}

export type ProductListProps = {
  products: ReadonlyArray<ProductListItem>
  selectedId?: string | null
  onSelect?: (product: ProductListItem) => void
  // Closes the open product, back to the full list.
  onShowAll?: () => void
  // Adds a product by name. Left out, the box only searches.
  onAdd?: (name: string) => void
  onScan?: () => void
  // A picture on each row, or an icon for products without one. On by default;
  // meant to follow a choice in the app's settings.
  showImages?: boolean
  style?: ViewStyle
  testID?: string
}

export function ProductList({
  products,
  selectedId,
  onSelect,
  onShowAll,
  onAdd,
  onScan,
  showImages = true,
  style,
  testID,
}: ProductListProps) {
  const [query, setQuery] = useState("")
  const [pickedTags, setPickedTags] = useState<ReadonlyArray<string>>([])
  const [sort, setSort] = useState<ProductSort>("name")
  // Only the column titles reverse an order.
  const [direction, setDirection] = useState<1 | -1>(1)
  const wide = useWindowDimensions().width >= WIDE_LAYOUT_WIDTH
  const listRef = useRef<FlatList<ProductListItem>>(null)

  const allTags = countTags(products)
  // A tag can go (deleted, renamed) while it's picked; ignore it then.
  const tags = pickedTags.filter((tag) => allTags.has(tag))
  const name = query.trim()
  const shown = sortProducts(
    products.filter((product) => matches(product, name, tags)),
    sort,
    direction,
  )
  const shownTags = countTags(shown)
  const some = products.length > 0
  const beside = wide && !!selectedId
  const columns = wide && !selectedId

  const same = name
    ? products.find((product) => product.name.toLowerCase() === name.toLowerCase())
    : undefined
  const tagHits = name
    ? [...allTags]
        .filter(([tag]) => tag.toLowerCase().includes(name.toLowerCase()) && !tags.includes(tag))
        .slice(0, 3)
        .map(([tag, count]) => ({ tag, label: `Tag: ${tag} ${count}` }))
    : []

  // A new search, filter or order starts from the top.
  const view = [name, sort, direction, ...tags].join("\n")
  // biome-ignore lint/correctness/useExhaustiveDependencies: `view` is the trigger.
  useEffect(() => {
    listRef.current?.scrollToOffset({ offset: 0, animated: false })
  }, [view])

  function changeSort(next: ProductSort) {
    setSort(next)
    setDirection(1)
  }

  // A second click on the same title reverses it.
  function sortByTitle(next: ProductSort) {
    if (next === sort) setDirection(direction === 1 ? -1 : 1)
    else changeSort(next)
  }

  function toggleTag(tag: string) {
    setPickedTags(tags.includes(tag) ? tags.filter((t) => t !== tag) : [...tags, tag])
  }

  function clear() {
    setQuery("")
    setPickedTags([])
  }

  // Clears the search and filters too, so the new product is in the list.
  function add(newName: string) {
    onAdd?.(newName)
    clear()
  }

  // The search key opens an exact match. It only adds when nothing matches, so
  // searching for "milk" can't create a second one.
  function submit() {
    if (same) onSelect?.(same)
    else if (name && shown.length === 0 && tags.length === 0 && onAdd) add(name)
  }

  const offers =
    (name && onAdd && !same) || tagHits.length ? (
      <View style={styles.wrap}>
        {name && onAdd && !same ? (
          <Button variant="accent" accessibilityLabel={`Add “${name}”`} onPress={() => add(name)}>
            <Plus size={16} color={semantics.accentForeground} strokeWidth={2} />
            <Text numberOfLines={1} style={styles.addLabel}>{`Add “${name}”`}</Text>
          </Button>
        ) : null}
        {tagHits.map(({ tag, label }) => (
          <Chip
            key={tag}
            selected={false}
            onToggle={() => {
              toggleTag(tag)
              setQuery("")
            }}
          >
            {label}
          </Chip>
        ))}
      </View>
    ) : null
  const activeTags = tags.length ? (
    <View style={styles.wrap}>
      {tags.map((tag) => (
        <RemovableChip
          key={tag}
          removeLabel={`Remove ${tag} filter`}
          onRemove={() => toggleTag(tag)}
        >
          {tag}
        </RemovableChip>
      ))}
    </View>
  ) : null
  const box = (
    <View style={[styles.box, columns && styles.boxWide]}>
      <View style={styles.search}>
        <SearchBar
          value={query}
          onValueChange={setQuery}
          onSubmit={submit}
          placeholder={onAdd ? "Find or add" : "Search name, brand or tag"}
        />
      </View>
      {onScan ? (
        <IconButton variant="white" accessibilityLabel="Scan a barcode" onPress={onScan}>
          <Barcode size={20} color={iconButtonIconColor.white} strokeWidth={2} />
        </IconButton>
      ) : null}
      <ProductFilters
        sort={sort}
        onSortChange={changeSort}
        tags={[...allTags.keys()].map((tag) => ({ name: tag, count: shownTags.get(tag) ?? 0 }))}
        selectedTags={tags}
        onToggleTag={toggleTag}
        onClearTags={() => setPickedTags([])}
        resultCount={shown.length}
      />
    </View>
  )

  return (
    <View testID={testID} style={[styles.root, style]}>
      <View style={styles.top}>
        {beside && onShowAll ? (
          <Pressable
            accessibilityRole="button"
            onPress={onShowAll}
            style={({ pressed }) => [styles.back, pressed && styles.backPressed]}
          >
            <ChevronLeft size={16} color={semantics.primary} strokeWidth={2} />
            <Text style={styles.backLabel}>Full list</Text>
          </Pressable>
        ) : (
          <View style={styles.heading}>
            <Text accessibilityRole="header" style={styles.title}>
              Products
            </Text>
            {some ? <Text style={styles.count}>{products.length}</Text> : null}
          </View>
        )}
        {some ? box : null}
        {some ? offers : null}
        {activeTags}
      </View>

      <FlatList
        ref={listRef}
        data={shown}
        keyExtractor={(product) => product.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets
        style={styles.fill}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          some ? (
            <NoMatches name={name} tags={tags} canAdd={!!onAdd} onClear={clear} />
          ) : (
            <ProductsFirstRun onAdd={onAdd} onScan={onScan} />
          )
        }
        ListHeaderComponent={
          columns && shown.length ? (
            <TableHeader
              columns={TITLES}
              sortKey={sort}
              sortDir={direction}
              onSort={sortByTitle}
              style={styles.titles}
            />
          ) : null
        }
        stickyHeaderIndices={columns && shown.length ? [0] : undefined}
        renderItem={({ item, index }) => (
          <ProductRow
            product={item}
            first={index === 0 && !columns}
            last={index === shown.length - 1}
            selected={item.id === selectedId}
            columns={columns}
            showImage={showImages}
            onSelect={() => onSelect?.(item)}
          />
        )}
      />
    </View>
  )
}

function NoMatches({
  name,
  tags,
  canAdd,
  onClear,
}: {
  name: string
  tags: ReadonlyArray<string>
  canAdd: boolean
  onClear: () => void
}) {
  return (
    <View style={styles.noMatches}>
      <Text accessibilityRole="header" style={styles.noMatchesTitle}>
        {name ? `No products match “${name}”` : "No product has all of these tags"}
      </Text>
      <Text style={styles.noMatchesText}>
        {tags.length
          ? `You're filtering by ${tags.join(", ")}.`
          : canAdd
            ? "Check the spelling, or add it as a new product."
            : "Check the spelling, or try a brand or tag."}
      </Text>
      <Button variant="white" onPress={onClear}>
        {tags.length ? "Clear filters" : "Clear search"}
      </Button>
    </View>
  )
}

function ProductRow({
  product,
  first,
  last,
  selected,
  columns,
  showImage,
  onSelect,
}: {
  product: ProductListItem
  first: boolean
  last: boolean
  selected: boolean
  columns: boolean
  showImage: boolean
  onSelect: () => void
}) {
  const { name, brand, tags = [], isNonFood, onHand, expires } = product
  const nonFood = isNonFood ? (
    <Badge variant="neutral">
      <Text>Non-food</Text>
    </Badge>
  ) : null
  // Brand and tags share a line under the name, except in columns.
  const under = columns ? brand : [brand, ...tags].filter(Boolean).join(", ")
  const amount = (
    <Text style={[styles.onHand, !onHand && styles.onHandNone]}>{onHand ?? "None in stock"}</Text>
  )
  const expiry = !expires ? null : expires.daysLeft > SOON_DAYS ? (
    <Text style={styles.date}>{expires.date}</Text>
  ) : (
    <Expiry expires={expires} />
  )

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onSelect}
      style={({ pressed }) => [
        styles.row,
        showImage && styles.rowWithImage,
        first && styles.rowFirst,
        last && styles.rowLast,
        pressed && styles.rowPressed,
        selected && styles.rowSelected,
      ]}
    >
      <View style={[styles.main, columns && styles.mainColumn]}>
        {showImage ? (
          <ProductImage src={product.imageUrl} tags={tags} isNonFood={isNonFood} />
        ) : null}
        <View style={styles.text}>
          <Text numberOfLines={1} style={[styles.name, columns && styles.nameColumn]}>
            {name}
          </Text>
          {under || (nonFood && !columns) ? (
            <View style={styles.under}>
              {columns ? null : nonFood}
              <Text numberOfLines={1} style={styles.note}>
                {under}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
      {columns ? (
        <>
          <View style={styles.tagColumn}>
            {nonFood}
            <Text numberOfLines={1} style={styles.tags}>
              {tags.join(", ")}
            </Text>
          </View>
          <View style={styles.factColumn}>{amount}</View>
          <View style={styles.factColumn}>{expiry}</View>
          <ChevronRight size={16} color={semantics.mutedForeground} strokeWidth={2} />
        </>
      ) : (
        <View style={styles.facts}>
          {amount}
          {expiry}
        </View>
      )}
    </Pressable>
  )
}

// Tag name to how many products have it, most used first.
function countTags(products: ReadonlyArray<ProductListItem>): Map<string, number> {
  const counts = new Map<string, number>()
  for (const { tags = [] } of products) {
    for (const tag of tags) counts.set(tag, (counts.get(tag) ?? 0) + 1)
  }
  return new Map([...counts].sort(([a, x], [b, y]) => y - x || a.localeCompare(b)))
}

function matches(product: ProductListItem, query: string, tags: ReadonlyArray<string>): boolean {
  const own = product.tags ?? []
  const q = query.toLowerCase()
  return (
    tags.every((tag) => own.includes(tag)) &&
    (!q || [product.name, product.brand, ...own].some((text) => text?.toLowerCase().includes(q)))
  )
}

function sortProducts(
  products: ReadonlyArray<ProductListItem>,
  sort: ProductSort,
  direction: 1 | -1,
) {
  return [...products].sort((a, b) => {
    const byName = a.name.localeCompare(b.name, undefined, { numeric: true })
    if (sort === "tags") {
      const [x, y] = [a.tags?.[0], b.tags?.[0]]
      if (!x || !y) return Number(!x) - Number(!y) || byName
      return x.localeCompare(y) * direction || byName
    }
    if (sort === "expiry") {
      // Without a date they go last, in either direction.
      if (!a.expires || !b.expires) return Number(!a.expires) - Number(!b.expires) || byName
      return (a.expires.daysLeft - b.expires.daysLeft) * direction || byName
    }
    if (sort === "newest") return (b.addedAt ?? "").localeCompare(a.addedAt ?? "") || byName
    return byName * direction
  })
}

const styles = StyleSheet.create({
  addLabel: {
    color: semantics.accentForeground,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.sm,
    maxWidth: 176,
  },
  back: {
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: semantics.muted,
    borderRadius: 999,
    flexDirection: "row",
    gap: 6,
    height: 44,
    paddingLeft: 10,
    paddingRight: 16,
  },
  backLabel: {
    color: semantics.primary,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.sm,
  },
  backPressed: { backgroundColor: semantics.border },
  box: { alignItems: "center", flexDirection: "row", gap: 8 },
  boxWide: { maxWidth: 520 },
  count: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.base,
    fontVariant: ["tabular-nums"],
  },
  date: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.xs,
    fontVariant: ["tabular-nums"],
  },
  factColumn: { alignItems: "flex-end", width: 120 },
  facts: { alignItems: "flex-end", flexShrink: 0, gap: 4 },
  fill: { flex: 1 },
  heading: { alignItems: "baseline", flexDirection: "row", gap: 10 },
  listContent: { paddingBottom: 12 },
  main: { alignItems: "center", flex: 1, flexDirection: "row", gap: 12, minWidth: 0 },
  mainColumn: { flex: 2.3 },
  name: { color: semantics.foreground, fontFamily: mobileFonts.sansBold, fontSize: fontSizes.sm },
  nameColumn: { fontSize: fontSizes.base },
  noMatches: {
    alignItems: "center",
    borderColor: semantics.input,
    borderRadius: 24,
    borderStyle: "dashed",
    borderWidth: 1,
    gap: 12,
    paddingHorizontal: 24,
    paddingVertical: 40,
  },
  noMatchesText: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
    textAlign: "center",
  },
  noMatchesTitle: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes.md,
    textAlign: "center",
  },
  note: {
    color: semantics.mutedForeground,
    flexShrink: 1,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.xs,
  },
  onHand: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.sm,
    fontVariant: ["tabular-nums"],
  },
  onHandNone: { color: semantics.mutedForeground, fontFamily: mobileFonts.sansRegular },
  root: { flex: 1, minHeight: 0, width: "100%" },
  // Rows draw the card between them, so the list can stay virtualized.
  row: {
    alignItems: "center",
    backgroundColor: semantics.inputBackground,
    borderBottomWidth: 1,
    borderColor: semantics.border,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    flexDirection: "row",
    gap: 12,
    minHeight: 64,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  rowFirst: { borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 1 },
  rowLast: { borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  rowPressed: { backgroundColor: semantics.muted },
  rowSelected: { backgroundColor: semantics.soft },
  rowWithImage: { minHeight: 72 },
  search: { flex: 1, minWidth: 0 },
  tagColumn: { alignItems: "center", flex: 1.6, flexDirection: "row", gap: 6, minWidth: 0 },
  tags: {
    color: semantics.mutedForeground,
    flexShrink: 1,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
  },
  text: { flex: 1, gap: 2, minWidth: 0 },
  title: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes["3xl"],
  },
  // Tops the card that the rows draw. The right padding clears their arrow.
  titles: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    gap: 12,
    paddingLeft: 17,
    paddingRight: 45,
  },
  top: { gap: 12, paddingBottom: 12 },
  under: { alignItems: "center", flexDirection: "row", gap: 6 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
})

// Same widths as the cells in ProductRow.
const TITLES: ReadonlyArray<TableColumn<ProductSort>> = [
  { label: "Product", sortKey: "name", style: styles.mainColumn },
  { label: "Tags", sortKey: "tags", style: styles.tagColumn },
  { label: "On hand", align: "right", style: { width: 120 } },
  { label: "Expires", sortKey: "expiry", align: "right", style: { width: 120 } },
]
