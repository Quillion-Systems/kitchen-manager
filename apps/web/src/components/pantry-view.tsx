import {
  Barcode,
  PackagePlus,
  PencilLine,
  Plus,
  ScrollText,
  ShoppingCart,
  Trash2,
  Utensils,
} from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { type ReactNode, type Ref, useEffect, useState } from "react"
import { EmptyState } from "./empty-state"
import { IconButton } from "./icon-button"
import { EXIT, SPRING } from "./motion"
import { type PantryItem, toListItem, totalText } from "./pantry-items"
import { ProductFilters, type ProductSort } from "./product-filters"
import { ProductImage } from "./product-image"
import {
  countTags,
  matches,
  type ProductListItem,
  ProductTable,
  rank,
  sortProducts,
} from "./product-table"
import { ProductsFirstRun } from "./products-first-run"
import { RemovableChip } from "./removable-chip"
import { onResultKeys, SearchBar } from "./search-bar"
import { Sheet, SheetActions } from "./sheet"
import { Loading, Skeleton } from "./skeleton"
import { usePhone } from "./swipe-row"

// The Pantry page: everything the household buys in one list, whether it's at
// home or out. One box finds and adds. Phones swipe rows and press them for
// their actions; larger screens open an item beside the list, in a Drawer.
//
// The search, filters and sort live here, so keep it mounted while items open
// and close. Render it inside AppNav: on phones the box sticks under its top bar.

export type PantryViewProps = {
  items: ReadonlyArray<PantryItem>
  // "2026-12-30"
  today: string
  loading?: boolean
  // The item open in the drawer.
  selectedId?: string | null
  // Opens the item's page or drawer.
  onOpen: (item: PantryItem) => void
  // Starts the add form: with what was typed, or for an item they already have.
  onAdd: (start: { name: string; item?: PantryItem }) => void
  onScan: () => void
  onUse: (item: PantryItem) => void
  onAddToList: (item: PantryItem) => void
  onEdit: (item: PantryItem) => void
  onDelete: (item: PantryItem) => void
  // A picture on each row, or an icon for items without one.
  showImages?: boolean
  className?: string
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
  onAdd,
  onScan,
  onUse,
  onAddToList,
  onEdit,
  onDelete,
  showImages = true,
  className,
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
  const hint = useSwipeHint(!loading)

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
    if (phone) setActionsId(item.id)
    else onOpen(item)
  }
  // A second press on the same title reverses it.
  function sortByTitle(next: ProductSort) {
    setDirection(next === sort && direction === 1 ? -1 : 1)
    setSort(next)
  }
  // Enter opens the top result, and only adds when nothing matches, so searching
  // for "milk" can't create a second one.
  function submit() {
    if (!name) return
    if (shown[0]) press(itemOf(shown[0]))
    else onAdd({ name })
  }

  const filters = {
    sort,
    onSortChange: (next: ProductSort) => {
      setSort(next)
      setDirection(1)
    },
    tags: [...allTags.keys()].map((tag) => ({ name: tag, count: foundTags.get(tag) ?? 0 })),
    selectedTags: tags,
    onToggleTag: (tag: string) => setPickedTags(toggled(tags, tag)),
    places: allPlaces.map((place) => ({
      name: place,
      count: foundPlaces.filter((each) => each === place).length,
    })),
    selectedPlaces: places,
    onTogglePlace: (place: string) => setPickedPlaces(toggled(places, place)),
    onClear: () => {
      setPickedTags([])
      setPickedPlaces([])
    },
    resultCount: shown.length,
  }

  // Nothing to search or filter yet, so it's only the ways to start.
  if (!items.length && !loading) {
    return (
      <Page className={`gap-6 ${className ?? ""}`}>
        <Title />
        <ProductsFirstRun onNew={(start) => onAdd({ name: start })} onScan={onScan} />
      </Page>
    )
  }

  return (
    <Page className={`gap-4 ${className ?? ""}`}>
      {/* A row pressed while the drawer is open switches it. */}
      {/* biome-ignore lint/a11y/noStaticElementInteractions: the arrow keys move from the box into its results. */}
      <div data-drawer-list onKeyDown={onResultKeys} className="flex min-w-0 flex-col gap-4">
        <div className="flex items-start justify-between gap-3">
          <Title subtitle="See what's at home and what you're out of." />
          <ProductFilters {...filters} iconOnly className="md:hidden" />
        </div>
        <div className="sticky top-14 z-10 -mx-4 flex bg-background px-4 py-2 sm:-mx-6 sm:px-6 md:static md:mx-0 md:flex-wrap md:items-center md:gap-2 md:px-0">
          <div className="flex min-w-0 flex-1 items-center gap-2 md:max-w-[440px]">
            <SearchBar
              value={query}
              onValueChange={setQuery}
              onSubmit={submit}
              placeholder="Find or add"
              className="h-12! min-w-0"
            />
            <IconButton
              variant="white"
              aria-label="Scan a barcode"
              onClick={onScan}
              className="shrink-0"
            >
              <Barcode />
            </IconButton>
            <IconButton
              variant="accent"
              aria-label={name ? `Add ${name}` : "Add food"}
              onClick={() => onAdd({ name })}
              className="shrink-0"
            >
              <Plus />
            </IconButton>
          </div>
          <ProductFilters {...filters} className="hidden md:block" />
        </div>
        {filtered ? (
          <ul aria-label="Picked filters" className="flex flex-wrap gap-2">
            <AnimatePresence mode="popLayout">
              {places.map((place) => (
                <Picked
                  key={`place-${place}`}
                  name={place}
                  onRemove={() => filters.onTogglePlace(place)}
                />
              ))}
              {tags.map((tag) => (
                <Picked key={`tag-${tag}`} name={tag} onRemove={() => filters.onToggleTag(tag)} />
              ))}
            </AnimatePresence>
          </ul>
        ) : null}
        <p role="status" className="sr-only">
          {name || filtered ? `${shown.length} of ${rows.length} items` : ""}
        </p>

        {loading ? (
          <PantryLoading />
        ) : shown.length ? (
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
          />
        ) : (
          <EmptyState>
            {name
              ? `Nothing matches “${name}”. Tap + to add it.`
              : "Nothing matches these filters."}
          </EmptyState>
        )}
      </div>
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
    </Page>
  )
}

const Page = ({ className, children }: { className: string; children: ReactNode }) => (
  <section
    aria-label="Pantry"
    className={`mx-auto flex w-full max-w-6xl min-w-0 flex-col ${className}`}
  >
    {children}
  </section>
)

const Title = ({ subtitle }: { subtitle?: string }) => (
  <div className="flex flex-col gap-1">
    <h1 className="text-3xl font-extrabold text-foreground">Pantry</h1>
    {subtitle ? <p className="text-sm text-muted-foreground">{subtitle}</p> : null}
  </div>
)

function Picked({
  name,
  onRemove,
  ref,
}: {
  name: string
  onRemove: () => void
  ref?: Ref<HTMLLIElement>
}) {
  return (
    <motion.li
      ref={ref}
      layout="position"
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.8, transition: EXIT }}
      transition={SPRING}
    >
      <RemovableChip removeLabel={`Remove ${name} filter`} onRemove={onRemove} className="h-9!">
        {name}
      </RemovableChip>
    </motion.li>
  )
}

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
  // Closed rather than gone, so it can slide away.
  if (!item) {
    return (
      <Sheet open={false} title="" onClose={onClose}>
        {null}
      </Sheet>
    )
  }
  const then = (run: (item: PantryItem) => void) => () => {
    onClose()
    run(item)
  }
  return (
    <Sheet
      open
      title={item.name}
      description={item.lots.length ? `${totalText(item)} at home` : "Out"}
      media={
        <ProductImage
          src={item.imageUrl}
          tags={item.tags}
          isNonFood={item.isNonFood}
          className="size-14!"
        />
      }
      onClose={onClose}
    >
      <SheetActions
        actions={[
          ...(item.lots.length
            ? [{ label: "Use some", icon: <Utensils />, onSelect: then(onUse) }]
            : []),
          { label: "Add to pantry", icon: <PackagePlus />, onSelect: then(onAdd) },
          { label: "Add to shopping list", icon: <ShoppingCart />, onSelect: then(onAddToList) },
          { label: "See details", icon: <ScrollText />, onSelect: then(onOpen) },
          { label: "Edit", icon: <PencilLine />, onSelect: then(onEdit) },
          {
            label: "Delete",
            icon: <Trash2 />,
            tone: "destructive",
            onSelect: then(onDelete),
          },
        ]}
      />
    </Sheet>
  )
}

const WIDTHS = ["w-28", "w-40", "w-32", "w-24", "w-36", "w-30", "w-44", "w-26", "w-38"]

function PantryLoading() {
  return (
    <Loading>
      <div className="overflow-clip rounded-3xl border border-border bg-input-background">
        <div className="hidden h-12 items-center border-b border-border px-5 lg:flex">
          <Skeleton className="h-3 w-12" />
        </div>
        {WIDTHS.map((width) => (
          <div
            key={width}
            className="flex min-h-18 items-center gap-3 border-t border-muted px-4 py-2.5 first:border-t-0 lg:px-5"
          >
            <Skeleton className="size-12 shrink-0 rounded-xl!" />
            <span className="flex flex-1 flex-col gap-1.5">
              <Skeleton className={`h-4 ${width}`} />
              <Skeleton className="h-3 w-20" />
            </span>
            <Skeleton className="h-3.5 w-14" />
          </div>
        ))}
      </div>
    </Loading>
  )
}

const HINT_KEY = "pantry-swipe-hint"

// True the first time this device shows the list, to nudge a row and show that
// rows swipe.
function useSwipeHint(ready: boolean) {
  const [hint, setHint] = useState(false)
  useEffect(() => {
    if (!ready || localStorage.getItem(HINT_KEY)) return
    localStorage.setItem(HINT_KEY, "seen")
    setHint(true)
  }, [ready])
  return hint
}
