import { Check, MapPin, PackageOpen, PencilLine, Plus, ShoppingCart, Utensils } from "lucide-react"
import type { ReactNode } from "react"
import { Badge } from "./badge"
import { Button } from "./button"
import { IconButton } from "./icon-button"
import { MotionItem, MotionList } from "./motion"
import { type SwipeAction, SwipeRow } from "./swipe-row"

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
  onAddToList?: () => void
  // Already on the shopping list, so the button says so instead.
  onList?: boolean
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
  onAddToList,
  onList = false,
  children,
  className,
}: StockSummaryProps) {
  const soon = useFirst && useFirst.daysLeft >= 0 && useFirst.daysLeft <= 1
  const by = !useFirst
    ? null
    : useFirst.daysLeft < 0
      ? `Expired ${useFirst.date}`
      : `Use ${lotCount > 1 ? "some " : ""}by ${soon ? (useFirst.daysLeft ? "tomorrow, " : "today, ") : ""}${useFirst.date}`
  const detail = total
    ? [by, useFirst?.location].filter(Boolean).join(" · ") || null
    : hadStock
      ? "You used the last of it."
      : "Add your first purchase to track it."
  // One bright button for the likely next step. The others match each other.
  const main = "w-full px-4 text-sm @lg:w-auto @lg:flex-1"
  const quiet =
    "min-w-0 flex-1 border-[1.5px] border-soft/45 px-3! text-sm text-cream-50! hover:bg-forest-700! aria-disabled:cursor-default aria-disabled:border-transparent aria-disabled:hover:bg-transparent!"
  const add = (
    <Button variant={total ? "ghost" : "accent"} className={total ? quiet : main} onClick={onAdd}>
      <Plus aria-hidden="true" className="size-4" />
      Add stock
    </Button>
  )

  return (
    <section
      aria-label="On hand"
      className={`@container flex flex-col gap-5 rounded-3xl bg-primary p-5 text-cream-50 ${className ?? ""}`}
    >
      <div className="flex flex-col gap-1">
        <p className="flex flex-wrap items-baseline gap-x-2.5 text-4xl font-extrabold tabular-nums text-accent">
          {total ?? (hadStock ? "None left" : "None yet")}
          {total && standardTotal ? (
            <span className="text-base font-semibold text-soft">{standardTotal}</span>
          ) : null}
        </p>
        {detail ? <p className="text-base tabular-nums text-cream-50">{detail}</p> : null}
      </div>
      <div className="flex flex-wrap gap-2">
        {total ? (
          <Button variant="accent" className={main} onClick={onUse}>
            <Utensils aria-hidden="true" className="size-4" />
            Use some
          </Button>
        ) : null}
        {add}
        {onAddToList ? (
          <Button
            variant="ghost"
            className={quiet}
            aria-label={onList ? "On your shopping list" : "Add to shopping list"}
            aria-disabled={onList || undefined}
            onClick={onList ? undefined : onAddToList}
          >
            {onList ? (
              <Check aria-hidden="true" className="size-4" />
            ) : (
              <ShoppingCart aria-hidden="true" className="size-4" />
            )}
            {onList ? "On your list" : "Add to list"}
          </Button>
        ) : null}
      </div>
      {children}
    </section>
  )
}

export type LotSwipe = (lot: StockLot) => { start?: SwipeAction[]; end?: SwipeAction[] }

export type StockLotListProps = {
  lots: ReadonlyArray<StockLot>
  // Left out, unopened lots just show no button.
  onMarkOpened?: (lot: StockLot) => void
  // Changes how much there is, where it is or its date.
  onEdit?: (lot: StockLot) => void
  // What swiping a lot does on phones.
  swipe?: LotSwipe
  className?: string
}

export function StockLotList({ lots, onMarkOpened, onEdit, swipe, className }: StockLotListProps) {
  if (lots.length === 0) return null
  return (
    <ul
      aria-label="Lots"
      className={`overflow-hidden rounded-2xl border border-border bg-input-background text-foreground ${className ?? ""}`}
    >
      <MotionList>
        {lots.map((lot, i) => (
          <MotionItem key={lot.id} index={i} className="border-t border-border first:border-t-0">
            <SwipeRow {...swipe?.(lot)} className="bg-input-background">
              <LotRow lot={lot} onMarkOpened={onMarkOpened} onEdit={onEdit} />
            </SwipeRow>
          </MotionItem>
        ))}
      </MotionList>
    </ul>
  )
}

function LotRow({
  lot,
  onMarkOpened,
  onEdit,
}: { lot: StockLot } & Pick<StockLotListProps, "onMarkOpened" | "onEdit">) {
  const place = lot.location ?? "No location"
  const meta = [lot.addedBy ? `Added by ${lot.addedBy}` : null, lot.price, lot.notes].filter(
    Boolean,
  )
  return (
    <div className="flex items-start gap-3 px-4 py-3">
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
      {onEdit ? (
        <IconButton
          variant="ghost"
          size="sm"
          aria-label={`Edit ${lot.amount} in ${place}`}
          onClick={() => onEdit(lot)}
          className="-mr-2 text-muted-foreground! hover:text-primary! max-md:size-11!"
        >
          <PencilLine />
        </IconButton>
      ) : null}
    </div>
  )
}
