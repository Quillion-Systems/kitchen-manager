import { fontSizes, mobileFonts, primitives, semantics } from "@kitchen-manager/design-tokens"
import { useState } from "react"
import { Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native"
import { EmptyState } from "./EmptyState"
import { expiryText } from "./ProductStock"
import { SearchBar } from "./SearchBar"

// RN mirror of apps/web/src/components/product-list.tsx — the Products list with
// search. A screen of its own on phones, beside an open product on wide tablets
// (see ProductsLayout). Rows keep the caller's order; search matches name, brand
// and tags. Put it in the screen's ScrollView.

export type ProductListItem = {
  id: string
  name: string
  brand?: string | null
  tags?: ReadonlyArray<string>
  isNonFood?: boolean
  // "4½ jars"; null when there's none on hand.
  onHand?: string | null
  // The soonest expiry among its lots.
  expires?: { date: string; daysLeft: number } | null
}

export type ProductListProps = {
  products: ReadonlyArray<ProductListItem>
  selectedId?: string | null
  onSelect?: (product: ProductListItem) => void
  style?: ViewStyle
  testID?: string
}

const URGENT_DAYS = 3

export function ProductList({ products, selectedId, onSelect, style, testID }: ProductListProps) {
  const [query, setQuery] = useState("")
  const q = query.trim().toLowerCase()
  const shown = q
    ? products.filter((p) =>
        [p.name, p.brand, ...(p.tags ?? [])].some((text) => text?.toLowerCase().includes(q)),
      )
    : products

  return (
    <View testID={testID} style={[styles.root, style]}>
      <Text accessibilityRole="header" style={styles.title}>
        Products
      </Text>
      <SearchBar value={query} onValueChange={setQuery} placeholder="Search name, brand or tag" />
      {products.length === 0 ? (
        <EmptyState>
          <Text>No products yet.</Text>
        </EmptyState>
      ) : shown.length === 0 ? (
        <EmptyState>
          <Text>{`No products match “${query.trim()}”.`}</Text>
        </EmptyState>
      ) : (
        <View accessibilityRole="list" style={styles.list}>
          {shown.map((product, index) => (
            <ProductRow
              key={product.id}
              product={product}
              first={index === 0}
              selected={product.id === selectedId}
              onSelect={() => onSelect?.(product)}
            />
          ))}
        </View>
      )}
    </View>
  )
}

function ProductRow({
  product,
  first,
  selected,
  onSelect,
}: {
  product: ProductListItem
  first: boolean
  selected: boolean
  onSelect: () => void
}) {
  const { expires } = product
  const urgent = !!expires && expires.daysLeft <= URGENT_DAYS
  const note = expires
    ? expires.daysLeft < 0
      ? "Expired"
      : expires.daysLeft <= 1
        ? `Expires ${expiryText(expires.daysLeft).toLowerCase()}`
        : `Expires ${expires.date}`
    : product.isNonFood
      ? "Non-food"
      : product.brand
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onSelect}
      style={({ pressed }) => [
        styles.row,
        !first && styles.divider,
        pressed && styles.rowPressed,
        selected && styles.rowSelected,
      ]}
    >
      <View style={styles.rowBody}>
        <Text numberOfLines={1} style={styles.name}>
          {product.name}
        </Text>
        {note ? (
          <Text numberOfLines={1} style={[styles.note, urgent && styles.noteUrgent]}>
            {note}
          </Text>
        ) : null}
      </View>
      <Text style={[styles.onHand, !product.onHand && styles.onHandNone]}>
        {product.onHand ?? "None"}
      </Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  divider: { borderTopColor: semantics.border, borderTopWidth: 1 },
  list: {
    backgroundColor: semantics.surface,
    borderColor: semantics.border,
    borderRadius: 24,
    borderWidth: 1,
    overflow: "hidden",
  },
  name: { color: semantics.foreground, fontFamily: mobileFonts.sansBold, fontSize: fontSizes.sm },
  note: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.xs,
  },
  noteUrgent: { color: primitives.amber[700], fontFamily: mobileFonts.sansSemibold },
  onHand: {
    color: semantics.foreground,
    flexShrink: 0,
    fontFamily: mobileFonts.sansMedium,
    fontSize: fontSizes.sm,
    fontVariant: ["tabular-nums"],
  },
  onHandNone: { color: semantics.mutedForeground, fontFamily: mobileFonts.sansRegular },
  root: { gap: 16, width: "100%" },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    minHeight: 64,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  rowBody: { flex: 1, minWidth: 0 },
  rowPressed: { backgroundColor: semantics.muted },
  rowSelected: { backgroundColor: semantics.soft },
  title: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes["3xl"],
  },
})
