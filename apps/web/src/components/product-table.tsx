import { ChevronRight, PencilLine, Trash2 } from "lucide-react"
import { Badge } from "./badge"
import { IconButton } from "./icon-button"
import { MotionItem, MotionList } from "./motion"
import type { ProductSort } from "./product-filters"
import { ProductImage } from "./product-image"
import { Expiry, SOON_DAYS } from "./product-stock"
import { Match } from "./search-bar"
import { type SwipeAction, SwipeRow } from "./swipe-row"
import { type TableColumn, TableHeader } from "./table-header"

// The household's items as rows on a card, under titles that sort: picture, name
// and brand, tags, where it's kept, how much there is and what expires next. On
// phones it's one column whose rows swipe. PantryView is the page around it.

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

// Item, tags (once there's room), place, amount, expiry, then an arrow or the
// quick actions. Shared by the titles and the rows so they line up.
const COLUMNS =
  "lg:grid lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_80px_100px_var(--end)] lg:gap-4 lg:px-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1.15fr)_minmax(0,1fr)_92px_108px_var(--end)] xl:gap-5"
const TITLES: ReadonlyArray<TableColumn<ProductSort>> = [
  { label: "Item", sortKey: "name" },
  { label: "Tags", sortKey: "tags", className: "lg:max-xl:hidden" },
  { label: "Kept in", sortKey: "place" },
  { label: "On hand", sortKey: "stock", align: "right" },
  { label: "Expires", sortKey: "expiry", align: "right" },
]

export type ProductTableProps = {
  // In the order to show them; see `sortProducts`.
  products: ReadonlyArray<ProductListItem>
  selectedId?: string | null
  onSelect?: (product: ProductListItem) => void
  // Quick actions at the end of each row, from `md`. Phones get them by swiping.
  onEdit?: (product: ProductListItem) => void
  onDelete?: (product: ProductListItem) => void
  // What swiping a row does on phones.
  swipe?: (product: ProductListItem) => { start?: SwipeAction[]; end?: SwipeAction[] }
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
}: ProductTableProps) {
  const quick = !!(onEdit || onDelete)
  return (
    <div
      className={`overflow-clip rounded-3xl border border-border bg-input-background ${quick ? "[--end:76px]" : "[--end:16px]"}`}
    >
      {/* Stays at the top of the window while a long list scrolls. */}
      <TableHeader
        columns={TITLES}
        sortKey={sort}
        sortDir={direction}
        onSort={onSort}
        className={`sticky top-0 z-1 hidden ${COLUMNS}`}
      />
      <ul data-results>
        <MotionList filter={`${query}|${filterKey}|${sort}|${direction}`}>
          {products.map((product, i) => (
            <MotionItem
              key={product.id}
              index={i}
              className="border-t border-muted first:border-t-0"
            >
              <SwipeRow
                hint={hint && i === 0}
                {...swipe?.(product)}
                className="bg-input-background"
              >
                <div className="group relative">
                  <ProductRow
                    product={product}
                    query={query}
                    selected={product.id === selectedId}
                    showImage={showImages}
                    quick={quick}
                    onSelect={() => onSelect?.(product)}
                  />
                  {quick ? (
                    <div className="absolute top-1/2 right-3 hidden -translate-y-1/2 gap-1 md:flex">
                      {onEdit ? (
                        <IconButton
                          variant="ghost"
                          size="sm"
                          aria-label={`Edit ${product.name}`}
                          onClick={() => onEdit(product)}
                          className="text-muted-foreground! hover:text-primary!"
                        >
                          <PencilLine />
                        </IconButton>
                      ) : null}
                      {onDelete ? (
                        <IconButton
                          variant="ghost"
                          size="sm"
                          aria-label={`Delete ${product.name}`}
                          onClick={() => onDelete(product)}
                          className="text-muted-foreground! hover:text-destructive!"
                        >
                          <Trash2 />
                        </IconButton>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </SwipeRow>
            </MotionItem>
          ))}
        </MotionList>
      </ul>
    </div>
  )
}

function ProductRow({
  product: { name, brand, tags = [], isNonFood, imageUrl, onHand, expires, place },
  query,
  selected,
  showImage,
  quick,
  onSelect,
}: {
  product: ProductListItem
  query: string
  selected: boolean
  showImage: boolean
  // Leaves room for the quick actions at the end.
  quick: boolean
  onSelect: () => void
}) {
  // Place, brand and tags share a line under the name, except on desktop, where
  // they have columns of their own.
  const about = [brand, ...tags].filter(Boolean).join(", ")
  return (
    <button
      type="button"
      aria-current={selected || undefined}
      onClick={onSelect}
      className={`flex w-full items-center gap-3 px-4 py-2.5 text-left outline-none transition-colors focus-visible:ring-3 focus-visible:ring-accent focus-visible:ring-inset ${COLUMNS} ${
        showImage ? "min-h-18" : "min-h-16 lg:min-h-14"
      } ${quick ? "md:max-lg:pr-25" : ""} ${selected ? "bg-soft" : "group-hover:bg-surface"}`}
    >
      <span className="flex min-w-0 flex-1 items-center gap-3">
        {showImage ? <ProductImage src={imageUrl} tags={tags} isNonFood={isNonFood} /> : null}
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span
            className={`line-clamp-2 text-sm leading-snug break-words lg:text-base ${query ? "font-medium text-forest-700" : "font-bold text-foreground"}`}
          >
            <Match text={name} query={query} />
          </span>
          {place || about ? (
            <span className="truncate text-xs text-muted-foreground lg:hidden">
              {place}
              {place && about ? " · " : ""}
              <Match text={about} query={query} />
            </span>
          ) : null}
          {brand ? (
            <span className="hidden truncate text-sm text-muted-foreground lg:block">
              <Match text={brand} query={query} />
            </span>
          ) : null}
        </span>
      </span>
      <span className="hidden truncate text-sm text-muted-foreground xl:block">
        <Match text={tags.join(", ")} query={query} />
      </span>
      <span className="hidden truncate text-sm text-muted-foreground lg:block">{place}</span>
      <span className="flex shrink-0 flex-col items-end gap-1 lg:contents">
        <span className="text-right text-sm font-semibold tabular-nums text-foreground">
          {onHand ?? (
            <Badge variant="danger" dot>
              Out
            </Badge>
          )}
        </span>
        {expires ? (
          <span className="text-right">
            {expires.daysLeft > SOON_DAYS ? (
              <span className="text-xs tabular-nums text-muted-foreground lg:text-sm">
                {expires.date}
              </span>
            ) : (
              <Expiry expires={expires} />
            )}
          </span>
        ) : (
          <span className="hidden lg:block" />
        )}
      </span>
      {quick ? null : (
        <ChevronRight aria-hidden="true" className="hidden size-4 text-muted-foreground lg:block" />
      )}
    </button>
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
