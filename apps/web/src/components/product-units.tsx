import { EmptyState } from "./empty-state"

// A product's own units and conversions, one per row ("1 bottle = 300 ml").
export type ProductUnitConversion = {
  id: string
  // "1 bottle"
  from: string
  // "300 ml"
  to: string
}

export type ProductUnitsProps = {
  conversions: ReadonlyArray<ProductUnitConversion>
  className?: string
}

export function ProductUnits({ conversions, className }: ProductUnitsProps) {
  if (conversions.length === 0) {
    return <EmptyState className={className}>No units or conversions yet.</EmptyState>
  }
  return (
    <ul
      aria-label="Units and conversions"
      className={`overflow-hidden rounded-2xl border border-border bg-input-background ${className ?? ""}`}
    >
      {conversions.map((conversion) => (
        <li
          key={conversion.id}
          className="flex min-h-11 items-center justify-between gap-3 border-t border-border px-4 py-2 text-sm first:border-t-0"
        >
          <span className="font-bold text-foreground">{conversion.from}</span>
          <span className="tabular-nums text-muted-foreground">= {conversion.to}</span>
        </li>
      ))}
    </ul>
  )
}
