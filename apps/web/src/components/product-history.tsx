import {
  ArrowRight,
  type LucideIcon,
  MapPin,
  PackageOpen,
  PencilLine,
  Trash2,
  Utensils,
} from "lucide-react"
import { Button } from "./button"
import { EmptyState } from "./empty-state"

// A product's recent stock changes, newest first. Compact on purpose: the full
// history opens separately through `onViewAll`. The kinds match the inventory
// log ("adjusted" is a corrected amount).

export type ProductHistoryEvent = {
  id: string
  kind: "used" | "wasted" | "adjusted" | "moved" | "opened"
  // "Used ½ jar"
  label: string
  // "Spoiled", "Fridge to Freezer"
  detail?: string | null
  // "Fri, Dec 25"
  when: string
  by?: string | null
}

export type ProductHistoryProps = {
  events: ReadonlyArray<ProductHistoryEvent>
  limit?: number
  onViewAll?: () => void
  className?: string
}

const KIND_ICON: Record<ProductHistoryEvent["kind"], LucideIcon> = {
  used: Utensils,
  wasted: Trash2,
  adjusted: PencilLine,
  moved: MapPin,
  opened: PackageOpen,
}

export function ProductHistory({ events, limit = 5, onViewAll, className }: ProductHistoryProps) {
  if (events.length === 0) {
    return (
      <EmptyState className={className}>
        Nothing logged yet. Uses, moves and waste show up here.
      </EmptyState>
    )
  }
  return (
    <div className={`flex flex-col gap-4 ${className ?? ""}`}>
      <ul className="flex flex-col gap-3">
        {events.slice(0, limit).map((event) => {
          const Icon = KIND_ICON[event.kind]
          return (
            <li key={event.id} className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className={`grid size-8 shrink-0 place-items-center rounded-full [&_svg]:size-4 ${
                  event.kind === "wasted" ? "bg-rust-300 text-rust-700" : "bg-soft text-primary"
                }`}
              >
                <Icon />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm text-foreground">
                  <span className="font-semibold">{event.label}</span>
                  {event.detail ? (
                    <span className="text-muted-foreground"> · {event.detail}</span>
                  ) : null}
                </p>
                <p className="text-xs text-muted-foreground">
                  {[event.when, event.by].filter(Boolean).join(" · ")}
                </p>
              </div>
            </li>
          )
        })}
      </ul>
      {onViewAll ? (
        <Button variant="ghost" size="sm" onClick={onViewAll} className="self-start">
          View all history
          <ArrowRight aria-hidden="true" className="size-4" />
        </Button>
      ) : null}
    </div>
  )
}
