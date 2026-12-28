import { MapPin, PackageOpen, Plus, Utensils } from "lucide-react"
import type { ReactNode } from "react"
import { Badge } from "./badge"
import { Button } from "./button"

// What's on hand of one product. `StockSummary` is the dark panel with the
// total, what to use first, and the actions; `StockLotList` is the purchases
// underneath, one row per lot. Amounts, dates and prices arrive as display text
// ("½ jar", "Dec 30", "$3.79"): the caller already has the unit conversions and
// the household's currency.

export type StockLot = {
  id: string
  // "½ jar"
  amount: string
  // The same amount in a standard unit, when the product converts ("200 g").
  standardAmount?: string | null
  location?: string | null
  // Left out for lots that don't expire. `daysLeft` is negative once expired.
  expires?: { date: string; daysLeft: number } | null
  // "Dec 25"; set once the lot is opened.
  openedOn?: string | null
  addedBy?: string | null
  price?: string | null
  notes?: string | null
}

// How close to its date a lot starts to stand out.
export const SOON_DAYS = 7

export function expiryText(daysLeft: number): string {
  if (daysLeft < 0) return "Expired"
  if (daysLeft === 0) return "Today"
  if (daysLeft === 1) return "Tomorrow"
  return `In ${daysLeft} days`
}

export function Expiry({ expires }: { expires?: StockLot["expires"] }) {
  if (!expires) return <span className="text-sm text-muted-foreground">No expiry</span>
  if (expires.daysLeft > SOON_DAYS) {
    return <span className="text-sm font-medium tabular-nums text-foreground">{expires.date}</span>
  }
  return (
    <Badge variant={expires.daysLeft < 0 ? "danger" : "warning"} dot title={expires.date}>
      {expiryText(expires.daysLeft)}
    </Badge>
  )
}

export type StockSummaryProps = {
  // "4½ jars"; null when there's nothing on hand.
  total: string | null
  // "1.8 kg"
  standardTotal?: string | null
  lotCount?: number
  // The lot that expires soonest.
  useFirst?: { date: string; daysLeft: number; location?: string | null } | null
  // Whether the product was ever in stock, so an empty panel can say "None left"
  // rather than "None yet".
  hadStock?: boolean
  onUse?: () => void
  onAdd?: () => void
  // Usually the lots, on a white card inside the panel.
  children?: ReactNode
  className?: string
}

export function StockSummary({
  total,
  standardTotal,
  lotCount = 0,
  useFirst,
  hadStock = false,
  onUse,
  onAdd,
  children,
  className,
}: StockSummaryProps) {
  const lots = `${lotCount} ${lotCount === 1 ? "lot" : "lots"}`
  const detail = total
    ? standardTotal
      ? `${standardTotal} in ${lots}`
      : `In ${lots}`
    : hadStock
      ? "You used the last of it."
      : "Add your first purchase to track it."

  return (
    <section
      aria-label="On hand"
      className={`flex flex-col gap-5 rounded-3xl bg-primary p-5 text-cream-50 ${className ?? ""}`}
    >
      <dl className="flex flex-wrap items-end gap-x-10 gap-y-4">
        <div className="flex flex-col gap-1">
          <dt className="text-sm text-soft">On hand</dt>
          <dd className="text-4xl font-extrabold tabular-nums text-accent">
            {total ?? (hadStock ? "None left" : "None yet")}
          </dd>
          <dd className="text-sm tabular-nums text-soft">{detail}</dd>
        </div>
        {total && useFirst ? (
          <div className="flex flex-col gap-1">
            <dt className="text-sm text-soft">Use first</dt>
            <dd className="text-xl font-extrabold tabular-nums">{useFirst.date}</dd>
            <dd className="text-sm text-soft">
              {[expiryText(useFirst.daysLeft), useFirst.location].filter(Boolean).join(" · ")}
            </dd>
          </div>
        ) : null}
      </dl>
      <div className="flex flex-wrap gap-2">
        {total ? (
          <Button variant="accent" className="min-w-32 flex-1 px-4 text-sm" onClick={onUse}>
            <Utensils aria-hidden="true" className="size-4" />
            Use some
          </Button>
        ) : null}
        <Button
          variant={total ? "soft" : "accent"}
          className="min-w-32 flex-1 px-4 text-sm"
          onClick={onAdd}
        >
          <Plus aria-hidden="true" className="size-4" />
          Add stock
        </Button>
      </div>
      {children}
    </section>
  )
}

export type StockLotListProps = {
  lots: ReadonlyArray<StockLot>
  // Left out, unopened lots just show no button.
  onMarkOpened?: (lot: StockLot) => void
  className?: string
}

export function StockLotList({ lots, onMarkOpened, className }: StockLotListProps) {
  if (lots.length === 0) return null
  return (
    <ul
      aria-label="Lots"
      className={`overflow-hidden rounded-2xl border border-border bg-input-background text-foreground ${className ?? ""}`}
    >
      {lots.map((lot) => (
        <LotRow key={lot.id} lot={lot} onMarkOpened={onMarkOpened} />
      ))}
    </ul>
  )
}

function LotRow({ lot, onMarkOpened }: { lot: StockLot; onMarkOpened?: (lot: StockLot) => void }) {
  const place = lot.location ?? "No location"
  const meta = [lot.addedBy ? `Added by ${lot.addedBy}` : null, lot.price, lot.notes].filter(
    Boolean,
  )
  return (
    <li className="flex items-start gap-3 border-t border-border px-4 py-3 first:border-t-0">
      <div className="w-20 shrink-0">
        <div className="text-base font-extrabold tabular-nums">{lot.amount}</div>
        {lot.standardAmount ? (
          <div className="text-xs tabular-nums text-muted-foreground">{lot.standardAmount}</div>
        ) : null}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex min-w-0 items-center gap-1 text-sm font-bold">
          <MapPin aria-hidden="true" className="size-3.5 shrink-0 text-forest-700" />
          <span className="truncate">{place}</span>
        </div>
        {meta.length ? (
          <p className="text-xs leading-normal break-words text-muted-foreground">
            {meta.join(" · ")}
          </p>
        ) : null}
        <div className="flex min-h-9 flex-wrap items-center gap-x-3 gap-y-1">
          <Expiry expires={lot.expires} />
          {lot.openedOn ? (
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <PackageOpen aria-hidden="true" className="size-3.5" />
              Opened {lot.openedOn}
            </span>
          ) : onMarkOpened ? (
            <button
              type="button"
              aria-label={`Mark ${lot.amount} in ${place} opened`}
              onClick={() => onMarkOpened(lot)}
              className="min-h-9 rounded-md text-xs font-bold text-primary underline underline-offset-2 outline-none hover:text-forest-900 focus-visible:ring-3 focus-visible:ring-accent"
            >
              Mark opened
            </button>
          ) : null}
        </div>
      </div>
    </li>
  )
}
