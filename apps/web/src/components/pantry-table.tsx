import type { ReactNode } from "react"
import { Badge } from "./badge"

// The Dashboard C pantry table: six fixed columns on a bordered, rounded
// surface. Header strip in cream-200, data rows in surface cream-50, hairline
// divider between. Columns are width-sized per Figma so columns align cleanly
// without a measurement pass.
//
// Data-driven: `rows` is the pantry inventory. For custom body layouts (empty
// state, loading skeletons, grouped rows) drop into the composition form via
// <PantryTableHeader /> + your own rows instead of using the top-level Table.

const COL = {
  item: "w-[280px] flex-1",
  location: "w-[110px] shrink-0",
  qty: "w-[90px] shrink-0",
  expires: "w-[120px] shrink-0",
  status: "w-[140px] shrink-0",
  action: "w-[120px] shrink-0",
} as const

export type PantryStatusTone = "danger" | "warning" | "soft" | "success" | "neutral"

export type PantryRow = {
  id: string
  // Short 2-char initial for the leading tile ("Sp", "Dc", "Le"...).
  initial: string
  name: string
  location: string
  // Rendered in a monospace font for neat column alignment of mixed units.
  qty: string
  expires: string
  status: { label: string; tone: PantryStatusTone }
  action?: { label: string; onClick?: () => void }
}

export type PantryTableProps = {
  rows: PantryRow[]
}

export function PantryTable({ rows }: PantryTableProps) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
      <div className="min-w-[940px]">
        <PantryTableHeader />
        <div>
          {rows.map((row, index) => (
            <PantryTableRow key={row.id} row={row} divider={index > 0} />
          ))}
        </div>
      </div>
    </div>
  )
}

export function PantryTableHeader() {
  return (
    <div className="flex h-11 items-center gap-4 border-b border-border bg-cream-200 px-5">
      <HeaderCell className={COL.item}>Item</HeaderCell>
      <HeaderCell className={COL.location}>Location</HeaderCell>
      <HeaderCell className={COL.qty}>On hand</HeaderCell>
      <HeaderCell className={COL.expires}>Expires</HeaderCell>
      <HeaderCell className={COL.status}>Status</HeaderCell>
      <HeaderCell className={COL.action}>{""}</HeaderCell>
    </div>
  )
}

export function PantryTableRow({
  row,
  divider = true,
}: {
  row: PantryRow
  divider?: boolean
}) {
  return (
    <div
      className={`flex h-[60px] items-center gap-4 px-5 ${
        divider ? "border-t border-border" : ""
      }`}
    >
      <div className={`flex items-center gap-3 ${COL.item}`}>
        <InitialTile>{row.initial}</InitialTile>
        <span className="truncate text-[15px] font-bold text-foreground">{row.name}</span>
      </div>
      <div className={`truncate text-sm text-muted-foreground ${COL.location}`}>
        {row.location}
      </div>
      <div className={`truncate font-mono text-sm font-medium text-foreground ${COL.qty}`}>
        {row.qty}
      </div>
      <div className={`truncate text-sm text-foreground ${COL.expires}`}>{row.expires}</div>
      <div className={COL.status}>
        <Badge variant={row.status.tone} dot>
          {row.status.label}
        </Badge>
      </div>
      <div className={`text-right ${COL.action}`}>
        {row.action ? (
          <button
            type="button"
            onClick={row.action.onClick}
            className="rounded-md text-base font-semibold text-primary underline underline-offset-2 hover:text-forest-900 focus-visible:ring-3 focus-visible:ring-accent focus-visible:outline-none"
          >
            {row.action.label}
          </button>
        ) : null}
      </div>
    </div>
  )
}

function HeaderCell({ className, children }: { className: string; children: ReactNode }) {
  return (
    <div
      className={`text-2xs font-normal uppercase tracking-[0.06em] text-forest-700 ${className}`}
    >
      {children}
    </div>
  )
}

function InitialTile({ children }: { children: ReactNode }) {
  return (
    <div className="flex size-8 shrink-0 items-center justify-center rounded-[9px] bg-forest-200 text-[13px] font-bold text-primary">
      {children}
    </div>
  )
}
