import { fontSizes, mobileFonts, primitives, semantics } from "@kitchen-manager/design-tokens"
import { PencilLine, Trash2 } from "lucide-react-native"
import { type ReactElement, useEffect, useRef } from "react"
import { FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native"
import { Badge } from "./Badge"
import { IconButton } from "./IconButton"
import { usePhone, WIDE_LAYOUT_WIDTH } from "./layout"
import { Cascade, CascadeList, useEaseRows } from "./motion"
import type { ProductSort } from "./ProductFilters"
import { ProductImage } from "./ProductImage"
import { Expiry, SOON_DAYS } from "./ProductStock"
import { Match } from "./SearchBar"
import { type SwipeActions, SwipeRow } from "./SwipeRow"
import { type TableColumn, TableHeader } from "./TableHeader"

// RN mirror of apps/web/src/components/product-table.tsx — the household's items
// as rows on a card: picture, name and brand, tags, where it's kept, how much
// there is and what expires next. On phones it's one column whose rows swipe. On
// wide tablets the rows are columns, under titles that sort. PantryView is the
// screen around it.
//
// It scrolls by itself, so give it a bounded height and don't put it in a
// ScrollView.

export type ProductListItem = {
  id: string
  name: string
  brand?: string | null
  tags?: ReadonlyArray<string>
  imageUrl?: string | null
  isNonFood?: boolean
  // "4½ jars"; null when there's none on hand.
  onHand?: string | null
  // Where it's kept, "Fridge, Freezer".
  place?: string | null
  // The soonest expiry among its lots.
  expires?: { date: string; daysLeft: number } | null
  // ISO timestamp, for the "Newest" order.
  addedAt?: string | null
}

export type ProductTableProps = {
  // In the order to show them; see `sortProducts`.
  products: ReadonlyArray<ProductListItem>
  selectedId?: string | null
  onSelect?: (product: ProductListItem) => void
  // Quick actions at the end of each row, on tablets. Phones get them by swiping.
  onEdit?: (product: ProductListItem) => void
  onDelete?: (product: ProductListItem) => void
  // What swiping a row does on phones.
  swipe?: (product: ProductListItem) => SwipeActions
  // A picture on each row, or an icon for products without one. On by default;
  // meant to follow a choice in the app's settings.
  showImages?: boolean
  // Bold in the rows.
  query?: string
  // Changes with the filters, so rows switch at once rather than slide.
  filterKey?: string
  sort: ProductSort
  direction: 1 | -1
  onSort: (sort: ProductSort) => void
  // Nudges the first row on phones, to show that rows swipe.
  hint?: boolean
  // Shown when there are no products.
  empty?: ReactElement
}

export function ProductTable({
  products,
  showImages = true,
  query = "",
  filterKey = "",
  selectedId,
  onSelect,
  onEdit,
  onDelete,
  swipe,
  sort,
  direction,
  onSort,
  hint = false,
  empty,
}: ProductTableProps) {
  const phone = usePhone()
  const columns = useWindowDimensions().width >= WIDE_LAYOUT_WIDTH
  const quick = !phone && !!(onEdit || onDelete)
  const list = useRef<FlatList<ProductListItem>>(null)
  const view = [query, filterKey, sort, direction].join("|")
  useEaseRows(
    products.map((product) => product.id),
    view,
  )
  // A new search, filter or order starts from the top.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `view` is the trigger.
  useEffect(() => {
    list.current?.scrollToOffset({ offset: 0, animated: false })
  }, [view])

  return (
    <CascadeList>
      <FlatList
        ref={list}
        data={products}
        extraData={[selectedId, query]}
        keyExtractor={(product) => product.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets
        style={styles.list}
        // The bottom is clear of a toast.
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={empty}
        ListHeaderComponent={
          columns && products.length ? (
            <TableHeader
              columns={TITLES}
              sortKey={sort}
              sortDir={direction}
              onSort={onSort}
              style={quick ? styles.titlesQuick : styles.titles}
            />
          ) : null
        }
        stickyHeaderIndices={columns && products.length ? [0] : undefined}
        renderItem={({ item, index }) => (
          // Rows draw the card between them, so the list can stay virtualized.
          <Cascade
            index={index}
            style={[
              styles.card,
              index === 0 && !columns && styles.cardFirst,
              index > 0 && styles.cardDivider,
              index === products.length - 1 && styles.cardLast,
            ]}
          >
            <SwipeRow hint={hint && index === 0} {...swipe?.(item)} style={styles.back}>
              <View style={[styles.line, item.id === selectedId && styles.selected]}>
                <ProductRow
                  product={item}
                  query={query}
                  selected={item.id === selectedId}
                  showImage={showImages}
                  columns={columns}
                  onSelect={() => onSelect?.(item)}
                />
                {quick ? (
                  <View style={styles.quick}>
                    {onEdit ? (
                      <IconButton
                        variant="ghost"
                        size="sm"
                        accessibilityLabel={`Edit ${item.name}`}
                        onPress={() => onEdit(item)}
                      >
                        <PencilLine size={16} color={semantics.mutedForeground} />
                      </IconButton>
                    ) : null}
                    {onDelete ? (
                      <IconButton
                        variant="ghost"
                        size="sm"
                        accessibilityLabel={`Delete ${item.name}`}
                        onPress={() => onDelete(item)}
                      >
                        <Trash2 size={16} color={semantics.mutedForeground} />
                      </IconButton>
                    ) : null}
                  </View>
                ) : null}
              </View>
            </SwipeRow>
          </Cascade>
        )}
      />
    </CascadeList>
  )
}

function ProductRow({
  product: { name, brand, tags = [], isNonFood, imageUrl, onHand, expires, place },
  query,
  selected,
  showImage,
  columns,
  onSelect,
}: {
  product: ProductListItem
  query: string
  selected: boolean
  showImage: boolean
  columns: boolean
  onSelect: () => void
}) {
  // Place, brand and tags share a line under the name, except in columns.
  const about = columns ? (brand ?? "") : [brand, ...tags].filter(Boolean).join(", ")
  const where = columns ? null : place
  const out = "Out"
  const amount = onHand ? (
    <Text style={styles.onHand}>{onHand}</Text>
  ) : (
    <Badge variant="danger" dot>
      {out}
    </Badge>
  )
  const expiry = !expires ? null : expires.daysLeft > SOON_DAYS ? (
    <Text style={styles.quiet}>{expires.date}</Text>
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
        pressed && !selected && styles.pressed,
      ]}
    >
      <View style={[styles.main, columns && COLUMN.item]}>
        {showImage ? <ProductImage src={imageUrl} tags={tags} isNonFood={isNonFood} /> : null}
        <View style={styles.text}>
          <Text
            numberOfLines={2}
            style={[styles.name, columns && styles.nameColumn, !!query && styles.nameFound]}
          >
            <Match text={name} query={query} />
          </Text>
          {where || about ? (
            <Text numberOfLines={1} style={styles.quiet}>
              {where}
              {where && about ? " · " : ""}
              <Match text={about} query={query} />
            </Text>
          ) : null}
        </View>
      </View>
      {columns ? (
        <>
          <Text numberOfLines={1} style={[styles.cell, COLUMN.tags]}>
            <Match text={tags.join(", ")} query={query} />
          </Text>
          <Text numberOfLines={1} style={[styles.cell, COLUMN.place]}>
            {place}
          </Text>
          <View style={[styles.fact, COLUMN.fact]}>{amount}</View>
          <View style={[styles.fact, COLUMN.fact]}>{expiry}</View>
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
export function countTags(products: ReadonlyArray<ProductListItem>): Map<string, number> {
  const counts = new Map<string, number>()
  for (const { tags = [] } of products) {
    for (const tag of tags) counts.set(tag, (counts.get(tag) ?? 0) + 1)
  }
  return new Map([...counts].sort(([a, x], [b, y]) => y - x || a.localeCompare(b)))
}

export function rank({ name }: ProductListItem, query: string): number {
  const at = name.toLowerCase().indexOf(query.toLowerCase())
  return at === 0 ? 0 : at > 0 ? 1 : 2
}

export function matches(
  product: ProductListItem,
  query: string,
  tags: ReadonlyArray<string>,
): boolean {
  const own = product.tags ?? []
  const q = query.toLowerCase()
  return (
    (!tags.length || tags.some((tag) => own.includes(tag))) &&
    (!q || [product.name, product.brand, ...own].some((text) => text?.toLowerCase().includes(q)))
  )
}

export function sortProducts(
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
    if (sort === "place") {
      // What's out isn't kept anywhere, so it goes last.
      if (!a.place || !b.place) return Number(!a.place) - Number(!b.place) || byName
      return a.place.localeCompare(b.place) * direction || byName
    }
    // What's out leads.
    if (sort === "stock") return (Number(!!a.onHand) - Number(!!b.onHand)) * direction || byName
    if (sort === "expiry") {
      // Without a date they go last, in either direction.
      if (!a.expires || !b.expires)
        return (
          Number(!a.expires) - Number(!b.expires) || Number(!a.onHand) - Number(!b.onHand) || byName
        )
      return (a.expires.daysLeft - b.expires.daysLeft) * direction || byName
    }
    if (sort === "newest") return (b.addedAt ?? "").localeCompare(a.addedAt ?? "") || byName
    return byName * direction
  })
}

// The widths of the columns, for the titles and the cells.
const COLUMN = StyleSheet.create({
  fact: { width: 104 },
  item: { flex: 1.7 },
  place: { flex: 1 },
  tags: { flex: 1.1 },
})

const TITLES: ReadonlyArray<TableColumn<ProductSort>> = [
  { label: "Item", sortKey: "name", style: COLUMN.item },
  { label: "Tags", sortKey: "tags", style: COLUMN.tags },
  { label: "Kept in", sortKey: "place", style: COLUMN.place },
  { label: "On hand", sortKey: "stock", align: "right", style: COLUMN.fact },
  { label: "Expires", sortKey: "expiry", align: "right", style: COLUMN.fact },
]

const titles = {
  borderTopLeftRadius: 24,
  borderTopRightRadius: 24,
  gap: 16,
  // The row's padding and the card's outline.
  paddingLeft: 17,
  paddingRight: 17,
}

const styles = StyleSheet.create({
  back: { backgroundColor: semantics.inputBackground },
  card: {
    backgroundColor: semantics.inputBackground,
    borderColor: semantics.border,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    overflow: "hidden",
  },
  cardDivider: { borderTopColor: semantics.muted, borderTopWidth: 1 },
  cardFirst: { borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 1 },
  cardLast: { borderBottomLeftRadius: 24, borderBottomRightRadius: 24, borderBottomWidth: 1 },
  cell: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
  },
  fact: { alignItems: "flex-end" },
  facts: { alignItems: "flex-end", flexShrink: 0, gap: 4 },
  line: { alignItems: "center", flexDirection: "row" },
  list: { flex: 1 },
  listContent: { paddingBottom: 96 },
  main: { alignItems: "center", flex: 1, flexDirection: "row", gap: 12, minWidth: 0 },
  name: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.sm,
    lineHeight: 19,
  },
  nameColumn: { fontSize: fontSizes.base, lineHeight: 22 },
  nameFound: { color: primitives.forest[700], fontFamily: mobileFonts.sansMedium },
  onHand: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.sm,
    fontVariant: ["tabular-nums"],
  },
  pressed: { backgroundColor: semantics.surface },
  quick: { flexDirection: "row", gap: 8, paddingRight: 12 },
  quiet: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.xs,
    fontVariant: ["tabular-nums"],
  },
  row: {
    alignItems: "center",
    flex: 1,
    flexDirection: "row",
    gap: 16,
    minHeight: 64,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  rowWithImage: { minHeight: 72 },
  selected: { backgroundColor: semantics.soft },
  text: { flex: 1, gap: 2, minWidth: 0 },
  // Tops the card that the rows draw.
  titles,
  // Also clears the quick actions: two buttons, their gap and the space after.
  titlesQuick: { ...titles, paddingRight: titles.paddingRight + 92 },
})
