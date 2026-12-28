import { useState } from "react"
import { EmptyState } from "./empty-state"
import { expiryText } from "./product-stock"
import { SearchBar } from "./search-bar"

// The Products list with search. Beside an open product on desktop, and a
// screen of its own on phones (see ProductsLayout). Rows keep the caller's
// order; search matches name, brand and tags.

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
  className?: string
}

const URGENT_DAYS = 3

export function ProductList({ products, selectedId, onSelect, className }: ProductListProps) {
  const [query, setQuery] = useState("")
  const q = query.trim().toLowerCase()
  const shown = q
    ? products.filter((p) =>
        [p.name, p.brand, ...(p.tags ?? [])].some((text) => text?.toLowerCase().includes(q)),
      )
    : products

  return (
    <section aria-label="Products" className={`flex min-w-0 flex-col gap-4 ${className ?? ""}`}>
      <h1 className="text-3xl font-extrabold text-foreground">Products</h1>
      <SearchBar
        value={query}
        onValueChange={setQuery}
        placeholder="Search name, brand or tag"
        className="h-12"
      />
      {products.length === 0 ? (
        <EmptyState>No products yet.</EmptyState>
      ) : shown.length === 0 ? (
        <EmptyState>No products match “{query.trim()}”.</EmptyState>
      ) : (
        <ul className="overflow-hidden rounded-3xl border border-border bg-surface">
          {shown.map((product) => (
            <li key={product.id} className="border-t border-border first:border-t-0">
              <ProductRow
                product={product}
                selected={product.id === selectedId}
                onSelect={() => onSelect?.(product)}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function ProductRow({
  product,
  selected,
  onSelect,
}: {
  product: ProductListItem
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
    <button
      type="button"
      aria-current={selected || undefined}
      onClick={onSelect}
      className={`flex min-h-16 w-full items-center gap-3 px-4 py-2.5 text-left outline-none transition-colors focus-visible:ring-3 focus-visible:ring-accent focus-visible:ring-inset ${
        selected ? "bg-soft" : "hover:bg-muted"
      }`}
    >
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-bold text-foreground">{product.name}</span>
        {note ? (
          <span
            className={`truncate text-xs ${urgent ? "font-semibold text-amber-700" : "text-muted-foreground"}`}
          >
            {note}
          </span>
        ) : null}
      </span>
      <span
        className={`shrink-0 text-sm tabular-nums ${
          product.onHand ? "font-medium text-foreground" : "text-muted-foreground"
        }`}
      >
        {product.onHand ?? "None"}
      </span>
    </button>
  )
}
