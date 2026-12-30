import { fontSizes, mobileFonts, semantics } from "@kitchen-manager/design-tokens"
import * as SecureStore from "expo-secure-store"
import {
  Barcode,
  PackagePlus,
  PencilLine,
  Plus,
  ScrollText,
  ShoppingCart,
  Trash2,
  Utensils,
} from "lucide-react-native"
import { type ReactNode, useEffect, useRef, useState } from "react"
import { Keyboard, ScrollView, StyleSheet, Text, View } from "react-native"
import { EmptyState } from "./EmptyState"
import { IconButton, iconButtonIconColor } from "./IconButton"
import { usePhone } from "./layout"
import { easeLayout, FadeIn } from "./motion"
import { ProductFilters, type ProductSort } from "./ProductFilters"
import { ProductImage } from "./ProductImage"
import { ProductsFirstRun } from "./ProductsFirstRun"
import {
  countTags,
  matches,
  type ProductListItem,
  ProductTable,
  rank,
  sortProducts,
} from "./ProductTable"
import { type PantryItem, toListItem, totalText } from "./pantryItems"
import { RemovableChip } from "./RemovableChip"
import { SearchBar } from "./SearchBar"
import { ActionSheet } from "./Sheet"
import { Loading, Skeleton } from "./Skeleton"

// RN mirror of apps/web/src/components/pantry-view.tsx — the Pantry screen:
// everything the household buys in one list, whether it's at home or out. One box
// finds and adds. Phones swipe rows and press them for their actions. Tablets
// open an item beside the list, in a Drawer.
//
// The search, filters and sort live here, so keep it mounted while items open
// and close. It fills its parent and scrolls by itself, so don't put it in a
// ScrollView.

export type PantryViewProps = {
  items: ReadonlyArray<PantryItem>
  // "2026-12-30"
  today: string
  loading?: boolean
  // The item open in the drawer.
  selectedId?: string | null
  // Opens the item's page or drawer.
  onOpen: (item: PantryItem) => void
  // Pressing an empty spot while an item is open in the drawer.
  onCloseItem?: () => void
  // Starts the add form: with what was typed, or for an item they already have.
  onAdd: (start: { name: string; item?: PantryItem }) => void
  onScan: () => void
  onUse: (item: PantryItem) => void
  onAddToList: (item: PantryItem) => void
  onEdit: (item: PantryItem) => void
  onDelete: (item: PantryItem) => void
  // A picture on each row, or an icon for items without one.
  showImages?: boolean
}

const OUT = "Out"
const placesOf = (row: ProductListItem) => (row.place ? row.place.split(", ") : [OUT])
const toggled = (list: ReadonlyArray<string>, value: string) =>
  list.includes(value) ? list.filter((each) => each !== value) : [...list, value]

export function PantryView({
  items,
  today,
  loading = false,
  selectedId,
  onOpen,
  onCloseItem,
  onAdd,
  onScan,
  onUse,
  onAddToList,
  onEdit,
  onDelete,
  showImages = true,
}: PantryViewProps) {
  const phone = usePhone()
  const [query, setQuery] = useState("")
  // What to use first leads until a title is pressed.
  const [sort, setSort] = useState<ProductSort>("expiry")
  // Only the column titles reverse an order.
  const [direction, setDirection] = useState<1 | -1>(1)
  const [pickedPlaces, setPickedPlaces] = useState<ReadonlyArray<string>>([])
  const [pickedTags, setPickedTags] = useState<ReadonlyArray<string>>([])
  // The item whose actions are open, on phones.
  const [actionsId, setActionsId] = useState<string | null>(null)
  const hint = useSwipeHint(phone && !loading && items.length > 0)

  const rows = items.map((item) => toListItem(item, today))
  const itemOf = (row: { id: string }) => items.find((item) => item.id === row.id) as PantryItem
  const name = query.trim()
  // A tag or place can go while it's picked; ignore it then.
  const allTags = countTags(rows)
  const tags = pickedTags.filter((tag) => allTags.has(tag))
  const allPlaces = [...new Set(rows.flatMap(placesOf))].sort(
    (a, b) => Number(a === OUT) - Number(b === OUT) || a.localeCompare(b),
  )
  const places = pickedPlaces.filter((place) => allPlaces.includes(place))
  const inPlace = (row: ProductListItem) =>
    !places.length || placesOf(row).some((place) => places.includes(place))

  const shown = sortProducts(
    rows.filter((row) => matches(row, name, tags) && inPlace(row)),
    sort,
    direction,
    // Names that start with what was typed lead.
  ).sort((a, b) => rank(a, name) - rank(b, name))
  const foundTags = countTags(rows.filter((row) => matches(row, name, []) && inPlace(row)))
  const foundPlaces = rows.filter((row) => matches(row, name, tags)).flatMap(placesOf)
  const filtered = tags.length + places.length > 0

  function press(item: PantryItem) {
    Keyboard.dismiss()
    if (phone) setActionsId(item.id)
    else onOpen(item)
  }
  // A second press on the same title reverses it.
  function sortByTitle(next: ProductSort) {
    setDirection(next === sort && direction === 1 ? -1 : 1)
    setSort(next)
  }
  // The search key opens the top result, and only adds when nothing matches, so
  // searching for "milk" can't create a second one.
  function submit() {
    if (!name) return
    if (shown[0]) press(itemOf(shown[0]))
    else onAdd({ name })
  }
  const toggleTag = (tag: string) => {
    easeLayout()
    setPickedTags(toggled(tags, tag))
  }
  const togglePlace = (place: string) => {
    easeLayout()
    setPickedPlaces(toggled(places, place))
  }

  // Nothing to search or filter yet, so it's only the ways to start.
  if (!items.length && !loading) {
    return (
      <ScrollView style={styles.root} contentContainerStyle={styles.firstRun}>
        <Title />
        <ProductsFirstRun onNew={(start) => onAdd({ name: start })} onScan={onScan} />
      </ScrollView>
    )
  }

  return (
    <View
      // Only presses nothing else takes get here.
      onStartShouldSetResponder={() => !!selectedId && !!onCloseItem}
      onResponderRelease={onCloseItem}
      style={styles.root}
    >
      <View style={styles.page}>
        <View style={styles.head}>
          <Title subtitle="See what's at home and what you're out of." />
          <ProductFilters
            sort={sort}
            onSortChange={(next) => {
              setSort(next)
              setDirection(1)
            }}
            tags={[...allTags.keys()].map((tag) => ({ name: tag, count: foundTags.get(tag) ?? 0 }))}
            selectedTags={tags}
            onToggleTag={toggleTag}
            places={allPlaces.map((place) => ({
              name: place,
              count: foundPlaces.filter((each) => each === place).length,
            }))}
            selectedPlaces={places}
            onTogglePlace={togglePlace}
            onClear={() => {
              easeLayout()
              setPickedTags([])
              setPickedPlaces([])
            }}
            resultCount={shown.length}
          />
        </View>
        <View style={styles.box}>
          <View style={styles.search}>
            <SearchBar
              compact
              value={query}
              onValueChange={setQuery}
              onSubmit={submit}
              placeholder="Find or add"
            />
          </View>
          <IconButton variant="white" accessibilityLabel="Scan a barcode" onPress={onScan}>
            <Barcode size={20} color={iconButtonIconColor.white} />
          </IconButton>
          <IconButton
            variant="accent"
            accessibilityLabel={name ? `Add ${name}` : "Add food"}
            onPress={() => onAdd({ name })}
          >
            <Plus size={20} color={iconButtonIconColor.accent} />
          </IconButton>
        </View>
        {filtered ? (
          <View accessibilityLabel="Picked filters" style={styles.picked}>
            {places.map((place) => (
              <FadeIn key={`place-${place}`}>
                <RemovableChip
                  removeLabel={`Remove ${place} filter`}
                  onRemove={() => togglePlace(place)}
                >
                  {place}
                </RemovableChip>
              </FadeIn>
            ))}
            {tags.map((tag) => (
              <FadeIn key={`tag-${tag}`}>
                <RemovableChip removeLabel={`Remove ${tag} filter`} onRemove={() => toggleTag(tag)}>
                  {tag}
                </RemovableChip>
              </FadeIn>
            ))}
          </View>
        ) : null}

        {loading ? (
          <PantryLoading />
        ) : (
          <ProductTable
            products={shown}
            showImages={showImages}
            query={name}
            filterKey={[...tags, ...places].join()}
            hint={hint && !name}
            sort={sort}
            direction={direction}
            onSort={sortByTitle}
            selectedId={selectedId}
            onSelect={(row) => press(itemOf(row))}
            onEdit={(row) => onEdit(itemOf(row))}
            onDelete={(row) => onDelete(itemOf(row))}
            swipe={(row) => ({
              start: [
                row.onHand
                  ? {
                      label: "Use",
                      icon: Utensils,
                      tone: "go",
                      onSelect: () => onUse(itemOf(row)),
                    }
                  : {
                      label: "Shop",
                      icon: ShoppingCart,
                      tone: "go",
                      onSelect: () => onAddToList(itemOf(row)),
                    },
              ],
              end: [
                {
                  label: "Edit",
                  icon: PencilLine,
                  tone: "quiet",
                  onSelect: () => onEdit(itemOf(row)),
                },
                {
                  label: "Delete",
                  icon: Trash2,
                  tone: "delete",
                  removes: true,
                  onSelect: () => onDelete(itemOf(row)),
                },
              ],
            })}
            empty={
              <EmptyState>
                {name
                  ? `Nothing matches “${name}”. Tap + to add it.`
                  : "Nothing matches these filters."}
              </EmptyState>
            }
          />
        )}
      </View>
      <ItemActions
        item={items.find((item) => item.id === actionsId)}
        onClose={() => setActionsId(null)}
        onOpen={onOpen}
        onUse={onUse}
        onAdd={(item) => onAdd({ name: item.name, item })}
        onAddToList={onAddToList}
        onEdit={onEdit}
        onDelete={onDelete}
      />
    </View>
  )
}

const Title = ({ subtitle }: { subtitle?: string }): ReactNode => (
  <View style={styles.titleBlock}>
    <Text accessibilityRole="header" style={styles.title}>
      Pantry
    </Text>
    {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
  </View>
)

// Everything a row's swipes do, and more, without swiping. Phones only.
function ItemActions({
  item,
  onClose,
  onOpen,
  onUse,
  onAdd,
  onAddToList,
  onEdit,
  onDelete,
}: {
  item?: PantryItem
  onClose: () => void
} & Record<
  "onOpen" | "onUse" | "onAdd" | "onAddToList" | "onEdit" | "onDelete",
  (item: PantryItem) => void
>) {
  // Keeps the last one, to show while it slides away.
  const last = useRef(item)
  if (item) last.current = item
  const of = last.current
  if (!of) return null
  return (
    <ActionSheet
      open={!!item}
      title={of.name}
      description={of.lots.length ? `${totalText(of)} at home` : "Out"}
      media={<ProductImage src={of.imageUrl} tags={of.tags} isNonFood={of.isNonFood} size={56} />}
      onClose={onClose}
      actions={[
        ...(of.lots.length
          ? [{ label: "Use some", icon: Utensils, onSelect: () => onUse(of) }]
          : []),
        { label: "Add to pantry", icon: PackagePlus, onSelect: () => onAdd(of) },
        { label: "Add to shopping list", icon: ShoppingCart, onSelect: () => onAddToList(of) },
        { label: "See details", icon: ScrollText, onSelect: () => onOpen(of) },
        { label: "Edit", icon: PencilLine, onSelect: () => onEdit(of) },
        { label: "Delete", icon: Trash2, tone: "destructive", onSelect: () => onDelete(of) },
      ]}
    />
  )
}

const WIDTHS = [112, 160, 128, 96, 144, 120, 176, 104, 152]

function PantryLoading() {
  return (
    <Loading>
      <View style={styles.loading}>
        {WIDTHS.map((width, i) => (
          <View key={width} style={[styles.loadingRow, i > 0 && styles.loadingDivider]}>
            <Skeleton style={styles.loadingImage} />
            <View style={styles.loadingText}>
              <Skeleton style={{ height: 16, width }} />
              <Skeleton style={{ height: 12, width: 80 }} />
            </View>
            <Skeleton style={{ height: 14, width: 56 }} />
          </View>
        ))}
      </View>
    </Loading>
  )
}

const HINT_KEY = "pantry-swipe-hint"

// True the first time this device shows the list, to nudge a row and show that
// rows swipe.
function useSwipeHint(ready: boolean) {
  const [hint, setHint] = useState(false)
  useEffect(() => {
    if (!ready || SecureStore.getItem(HINT_KEY)) return
    SecureStore.setItem(HINT_KEY, "seen")
    setHint(true)
  }, [ready])
  return hint
}

const styles = StyleSheet.create({
  box: { alignItems: "center", flexDirection: "row", gap: 8, maxWidth: 520 },
  firstRun: { alignSelf: "center", gap: 24, maxWidth: 1152, padding: 16, width: "100%" },
  head: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
  },
  loading: {
    backgroundColor: semantics.inputBackground,
    borderColor: semantics.border,
    borderRadius: 24,
    borderWidth: 1,
    overflow: "hidden",
  },
  loadingDivider: { borderTopColor: semantics.muted, borderTopWidth: 1 },
  loadingImage: { borderRadius: 12, height: 48, width: 48 },
  loadingRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    minHeight: 72,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  loadingText: { flex: 1, gap: 6 },
  page: {
    alignSelf: "center",
    flex: 1,
    gap: 16,
    maxWidth: 1152,
    paddingHorizontal: 16,
    paddingTop: 16,
    width: "100%",
  },
  picked: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  root: { backgroundColor: semantics.background, flex: 1 },
  search: { flex: 1, minWidth: 0 },
  subtitle: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
  },
  title: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes["3xl"],
  },
  titleBlock: { flex: 1, gap: 4 },
})
