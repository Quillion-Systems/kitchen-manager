import { Barcode, ChevronLeft, ChevronRight, Plus } from "lucide-react"
import { type ReactNode, useEffect, useRef, useState } from "react"
import { Badge } from "./badge"
import { Button } from "./button"
import { Chip } from "./chip"
import { IconButton } from "./icon-button"
import { ActiveProductTags, ProductFilters, type ProductSort } from "./product-filters"
import { ProductImage } from "./product-image"
import { Expiry, SOON_DAYS } from "./product-stock"
import { ProductsFirstRun } from "./products-first-run"
import { SearchBar } from "./search-bar"

// The household's products. One box finds, filters by tag and adds.
//
// With nothing selected the list has the page to itself: on desktop each row
// lays its facts out in columns. With a product selected it's the narrow list
// beside it (see ProductsLayout). On phones the box sits above the tab bar, so
// render it inside AppNav.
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
  // A picture on each row, or an icon for products without one.
  showImages?: boolean
  className?: string
}

// The full desktop list: product, tags, on hand, expires, arrow. Shared by the
// titles and the rows so they line up.
const COLUMNS =
  "lg:grid lg:grid-cols-[minmax(0,2.3fr)_minmax(0,1.6fr)_120px_120px_16px] lg:gap-5 lg:px-5"

export function ProductList({
  products,
  selectedId,
  onSelect,
  onShowAll,
  onAdd,
  onScan,
  showImages = false,
  className,
}: ProductListProps) {
  const [query, setQuery] = useState("")
  const [pickedTags, setPickedTags] = useState<ReadonlyArray<string>>([])
  const [sort, setSort] = useState<ProductSort>("name")
  const scrollRef = useRef<HTMLDivElement>(null)

  const allTags = countTags(products)
  // A tag can go (deleted, renamed) while it's picked; ignore it then.
  const tags = pickedTags.filter((tag) => allTags.has(tag))
  const name = query.trim()
  const shown = sortProducts(
    products.filter((product) => matches(product, name, tags)),
    sort,
  )
  const shownTags = countTags(shown)
  const full = !selectedId

  const same = name
    ? products.find((product) => product.name.toLowerCase() === name.toLowerCase())
    : undefined
  const tagHits = name
    ? [...allTags]
        .filter(([tag]) => tag.toLowerCase().includes(name.toLowerCase()) && !tags.includes(tag))
        .slice(0, 3)
    : []

  // Beside a product the list scrolls by itself; bring its row into view, which
  // may be far down a long list.
  useEffect(() => {
    const scroller = scrollRef.current
    const row = scroller?.querySelector<HTMLElement>("[aria-current]")
    if (!selectedId || !scroller || !row) return
    const top = row.getBoundingClientRect().top - scroller.getBoundingClientRect().top
    if (top < 0 || top + row.offsetHeight > scroller.clientHeight) scroller.scrollTop += top
  }, [selectedId])

  function toggleTag(tag: string) {
    setPickedTags(tags.includes(tag) ? tags.filter((t) => t !== tag) : [...tags, tag])
  }

  // Clears the search and filters too, so the new product is in the list.
  function add(newName: string) {
    onAdd?.(newName)
    setQuery("")
    setPickedTags([])
  }

  // Enter opens an exact match. It only adds when nothing matches, so searching
  // for "milk" can't create a second one.
  function submit() {
    if (same) onSelect?.(same)
    else if (name && shown.length === 0 && tags.length === 0 && onAdd) add(name)
  }

  const box = (
    <div className="flex min-w-0 flex-1 items-center gap-2">
      <SearchBar
        value={query}
        onValueChange={setQuery}
        onSubmit={submit}
        placeholder={onAdd ? "Find or add" : "Search name, brand or tag"}
        className="h-12! min-w-0"
      />
      {onScan ? (
        <IconButton
          variant="white"
          aria-label="Scan a barcode"
          onClick={onScan}
          className="shrink-0"
        >
          <Barcode />
        </IconButton>
      ) : null}
    </div>
  )
  const offers =
    (name && onAdd && !same) || tagHits.length ? (
      <div className="flex min-w-0 flex-wrap gap-2">
        {name && onAdd && !same ? (
          <Button
            variant="accent"
            aria-label={`Add “${name}”`}
            onClick={() => add(name)}
            className="px-4 text-sm"
          >
            <Plus aria-hidden="true" className="size-4 shrink-0" />
            <span className="max-w-44 truncate">Add “{name}”</span>
          </Button>
        ) : null}
        {tagHits.map(([tag, count]) => (
          <Chip
            key={tag}
            selected={false}
            onToggle={() => {
              toggleTag(tag)
              setQuery("")
            }}
            className="h-12! px-4!"
          >
            Tag: {tag} <span className="font-medium tabular-nums">{count}</span>
          </Chip>
        ))}
      </div>
    ) : null
  const filters = {
    sort,
    onSortChange: setSort,
    tags: [...allTags.keys()].map((tag) => ({ name: tag, count: shownTags.get(tag) ?? 0 })),
    selectedTags: tags,
    onToggleTag: toggleTag,
    onClearTags: () => setPickedTags([]),
    resultCount: shown.length,
  }
  const some = products.length > 0

  return (
    <section
      aria-label="Products"
      // On phones, at least as tall as the space between AppNav's bars, which
      // keeps the box at the bottom when the list is short.
      className={`flex min-h-[calc(100dvh-168px)] min-w-0 flex-col gap-3 max-md:-mb-4 md:min-h-0 ${
        full ? "" : "lg:h-full"
      } ${className ?? ""}`}
    >
      {!full && onShowAll ? (
        <button
          type="button"
          onClick={onShowAll}
          className="hidden h-11 shrink-0 items-center gap-1.5 self-start rounded-full bg-muted pr-4 pl-2.5 text-sm font-semibold text-primary outline-none transition-colors hover:bg-border focus-visible:ring-3 focus-visible:ring-accent lg:inline-flex"
        >
          <ChevronLeft aria-hidden="true" className="size-4" />
          Full list
        </button>
      ) : (
        <h1 className="flex items-baseline gap-2.5 text-3xl font-extrabold text-foreground">
          Products
          {some ? (
            <span className="text-base font-semibold tabular-nums text-muted-foreground">
              {products.length}
            </span>
          ) : null}
        </h1>
      )}

      {some ? (
        <div
          className={`flex gap-2 ${full ? "flex-wrap items-center" : "flex-col"} ${
            tags.length ? "" : "max-md:hidden"
          }`}
        >
          <div className={`hidden md:flex ${full ? "w-[420px] max-w-full" : ""}`}>{box}</div>
          <ProductFilters {...filters} className="hidden md:block" />
          {tags.length ? (
            <div className="flex flex-wrap gap-2">
              <ActiveProductTags tags={tags} onRemove={toggleTag} />
            </div>
          ) : null}
          <div className="hidden md:block empty:hidden">{offers}</div>
        </div>
      ) : null}

      <p role="status" className="sr-only">
        {name || tags.length ? `${shown.length} of ${products.length} products` : ""}
      </p>

      <div ref={scrollRef} className={`min-w-0 ${full ? "" : "min-h-0 flex-1 lg:overflow-y-auto"}`}>
        {!some ? (
          <ProductsFirstRun onAdd={onAdd} onScan={onScan} />
        ) : shown.length === 0 ? (
          <NoMatches
            name={name}
            tags={tags}
            canAdd={!!onAdd}
            onClear={() => {
              setQuery("")
              setPickedTags([])
            }}
          />
        ) : (
          <div className="overflow-clip rounded-3xl border border-border bg-surface">
            {full ? <ColumnTitles /> : null}
            <ul>
              {shown.map((product) => (
                <li key={product.id} className="border-t border-border first:border-t-0">
                  <ProductRow
                    product={product}
                    selected={product.id === selectedId}
                    full={full}
                    showImage={showImages}
                    onSelect={() => onSelect?.(product)}
                  />
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {some ? (
        <Dock>
          {offers}
          <div className="flex items-center gap-2">
            {box}
            <ProductFilters {...filters} iconOnly />
          </div>
        </Dock>
      ) : null}
    </section>
  )
}

// Phones only: stays just above AppNav's tab bar while the list scrolls. The
// strip below it hides rows passing behind the tab bar.
function Dock({ children }: { children: ReactNode }) {
  return (
    <div className="sticky bottom-20 z-10 -mx-4 mt-auto flex flex-col gap-2 border-t border-border bg-background px-3 pt-3 pb-1 after:absolute after:inset-x-0 after:top-full after:h-24 after:bg-background md:hidden">
      {children}
    </div>
  )
}

// Stays at the top of the window while a long list scrolls.
function ColumnTitles() {
  return (
    <div
      className={`sticky top-0 z-1 hidden h-11 items-center border-b border-border bg-muted text-sm font-semibold text-muted-foreground ${COLUMNS}`}
    >
      <span>Product</span>
      <span>Tags</span>
      <span className="text-right">On hand</span>
      <span className="text-right">Expires</span>
    </div>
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
    <div className="flex flex-col items-center gap-2 rounded-3xl border border-dashed border-input px-6 py-10 text-center">
      <h2 className="max-w-full text-lg font-extrabold break-words text-foreground">
        {name ? `No products match “${name}”` : "No product has all of these tags"}
      </h2>
      <p className="text-sm text-muted-foreground">
        {tags.length
          ? `You're filtering by ${tags.join(", ")}.`
          : canAdd
            ? "Check the spelling, or add it as a new product."
            : "Check the spelling, or try a brand or tag."}
      </p>
      <Button variant="white" onClick={onClear} className="mt-2 text-sm">
        {tags.length ? "Clear filters" : "Clear search"}
      </Button>
    </div>
  )
}

function ProductRow({
  product,
  selected,
  full,
  showImage,
  onSelect,
}: {
  product: ProductListItem
  selected: boolean
  full: boolean
  showImage: boolean
  onSelect: () => void
}) {
  const { name, brand, tags = [], isNonFood, onHand, expires } = product
  const nonFood = isNonFood ? (
    <Badge variant="neutral" className="shrink-0 py-0.5!">
      Non-food
    </Badge>
  ) : null
  // Brand and tags share a line under the name, except in the full desktop
  // list, where tags have a column of their own.
  const under = [brand, ...tags].filter(Boolean).join(", ")
  return (
    <button
      type="button"
      aria-current={selected || undefined}
      onClick={onSelect}
      className={`flex w-full items-center gap-3 px-4 py-2.5 text-left outline-none transition-colors focus-visible:ring-3 focus-visible:ring-accent focus-visible:ring-inset ${
        showImage ? "min-h-18" : "min-h-16"
      } ${
        full ? `${COLUMNS} ${showImage ? "" : "lg:min-h-14"}` : ""
      } ${selected ? "bg-soft" : "hover:bg-muted"}`}
    >
      <span className="flex min-w-0 flex-1 items-center gap-3">
        {showImage ? (
          <ProductImage src={product.imageUrl} tags={tags} isNonFood={isNonFood} />
        ) : null}
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span
            className={`truncate text-sm font-bold text-foreground ${full ? "lg:text-base" : ""}`}
          >
            {name}
            {full && !showImage && brand ? (
              <span className="hidden text-sm font-medium text-muted-foreground lg:inline">
                {" · "}
                {brand}
              </span>
            ) : null}
          </span>
          {under || nonFood ? (
            <span
              className={`flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground ${full ? "lg:hidden" : ""}`}
            >
              {nonFood}
              <span className="truncate">{under}</span>
            </span>
          ) : null}
          {full && showImage && brand ? (
            <span className="hidden truncate text-sm text-muted-foreground lg:block">{brand}</span>
          ) : null}
        </span>
      </span>
      {full ? (
        <span className="hidden min-w-0 items-center gap-1.5 text-sm text-muted-foreground lg:flex">
          {nonFood}
          <span className="truncate">{tags.join(", ")}</span>
        </span>
      ) : null}
      <span className={`flex shrink-0 flex-col items-end gap-1 ${full ? "lg:contents" : ""}`}>
        <span
          className={`text-right text-sm tabular-nums ${
            onHand ? "font-semibold text-foreground" : "text-muted-foreground"
          }`}
        >
          {onHand ?? "None in stock"}
        </span>
        {expires ? (
          <span className="text-right">
            {expires.daysLeft > SOON_DAYS ? (
              <span className="text-xs tabular-nums text-muted-foreground">{expires.date}</span>
            ) : (
              <Expiry expires={expires} />
            )}
          </span>
        ) : full ? (
          <span className="hidden lg:block" />
        ) : null}
      </span>
      {full ? (
        <ChevronRight aria-hidden="true" className="hidden size-4 text-muted-foreground lg:block" />
      ) : null}
    </button>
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

function sortProducts(products: ReadonlyArray<ProductListItem>, sort: ProductSort) {
  return [...products].sort((a, b) => {
    const byName = a.name.localeCompare(b.name, undefined, { numeric: true })
    if (sort === "expiry") {
      const days = (p: ProductListItem) => p.expires?.daysLeft ?? Number.MAX_SAFE_INTEGER
      return days(a) - days(b) || byName
    }
    if (sort === "newest") return (b.addedAt ?? "").localeCompare(a.addedAt ?? "") || byName
    return byName
  })
}
