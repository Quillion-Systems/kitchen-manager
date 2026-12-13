import { Search } from "lucide-react"
import { useMemo, useState } from "react"
import { Badge, type BadgeProps } from "./badge"
import { Button } from "./button"
import { Chip } from "./chip"

export type PantryStockRow = {
  id: string
  name: string
  location: string
  onHand: number
  keepAtLeast: number
  unit: string
}

export type StockLevel = "Low" | "Running low" | "Stocked"

export function computeStockLevel(row: Pick<PantryStockRow, "onHand" | "keepAtLeast">): StockLevel {
  if (row.keepAtLeast <= 0) return "Stocked"
  if (row.onHand / row.keepAtLeast < 0.5) return "Low"
  if (row.onHand < row.keepAtLeast) return "Running low"
  return "Stocked"
}

const STOCK_BADGE_VARIANT: Record<StockLevel, BadgeProps["variant"]> = {
  Low: "danger",
  "Running low": "warning",
  Stocked: "soft",
}

const STOCK_RANK: Record<StockLevel, number> = {
  Low: 0,
  "Running low": 1,
  Stocked: 2,
}

type SortKey = "name" | "location" | "onHand" | "keepAtLeast" | "status"

export type DataTableProps = {
  rows: ReadonlyArray<PantryStockRow>
  locations?: ReadonlyArray<string>
  actionLabel?: string
  onRowAction?: (row: PantryStockRow) => void
  view?: "responsive" | "cards" | "table"
  className?: string
}

export function DataTable({
  rows,
  locations,
  actionLabel = "+ Shop",
  onRowAction,
  view = "responsive",
  className,
}: DataTableProps) {
  const [query, setQuery] = useState("")
  const [activeFilter, setActiveFilter] = useState("All")
  const [sortKey, setSortKey] = useState<SortKey>("name")
  const [sortDir, setSortDir] = useState<1 | -1>(1)

  const filterList = useMemo(() => {
    const derived = locations ?? Array.from(new Set(rows.map((r) => r.location)))
    return ["All", ...derived, "Low stock"]
  }, [locations, rows])

  const filteredAndSorted = useMemo(() => {
    const enriched = rows.map((row) => ({ ...row, status: computeStockLevel(row) }))
    const byFilter = enriched.filter((row) => {
      if (activeFilter === "All") return true
      if (activeFilter === "Low stock") return row.status !== "Stocked"
      return row.location === activeFilter
    })
    const q = query.trim().toLowerCase()
    const bySearch = q ? byFilter.filter((r) => r.name.toLowerCase().includes(q)) : byFilter

    return [...bySearch].sort((a, b) => {
      const va = sortKey === "status" ? STOCK_RANK[a.status] : a[sortKey]
      const vb = sortKey === "status" ? STOCK_RANK[b.status] : b[sortKey]
      if (va > vb) return sortDir
      if (va < vb) return -sortDir
      return 0
    })
  }, [rows, activeFilter, query, sortKey, sortDir])

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir((d) => (d === 1 ? -1 : 1))
    else {
      setSortKey(key)
      setSortDir(1)
    }
  }

  const columns: ReadonlyArray<{ key: SortKey; label: string }> = [
    { key: "name", label: "Item" },
    { key: "location", label: "Location" },
    { key: "onHand", label: "On hand" },
    { key: "keepAtLeast", label: "Keep at least" },
    { key: "status", label: "Status" },
  ]

  return (
    <div
      className={`flex w-full flex-col gap-4 rounded-3xl border border-border bg-surface p-5 sm:p-7 ${className ?? ""}`}
    >
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="flex h-11 min-w-52 flex-1 items-center gap-2 rounded-full border-[1.5px] border-input bg-input-background px-4 focus-within:border-primary focus-within:ring-3 focus-within:ring-accent sm:max-w-xs">
          <Search className="size-4 shrink-0 text-primary" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search items"
            aria-label="Search items"
            className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {filterList.map((filter) => (
            <Chip
              key={filter}
              selected={activeFilter === filter}
              onToggle={() => setActiveFilter(filter)}
              className="h-10 px-3.5 text-sm"
            >
              {filter}
            </Chip>
          ))}
        </div>

        <span className="ml-auto text-xs tabular-nums text-forest-700">
          {filteredAndSorted.length} of {rows.length} items
        </span>
      </div>

      {/* Mobile stacked cards (< md) */}
      <div
        className={`flex-col gap-2.5 ${
          view === "cards" ? "flex" : view === "table" ? "hidden" : "flex md:hidden"
        }`}
      >
        {filteredAndSorted.length === 0 ? (
          <div className="rounded-2xl border border-border bg-input-background p-8 text-center text-sm text-forest-700">
            No items match. Try a different filter.
          </div>
        ) : (
          filteredAndSorted.map((row) => (
            <div
              key={row.id}
              className="flex flex-col gap-2.5 rounded-2xl border border-border bg-input-background p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-bold text-foreground">{row.name}</div>
                  <div className="text-xs text-muted-foreground">{row.location}</div>
                </div>
                <Badge variant={STOCK_BADGE_VARIANT[row.status]} dot>
                  {row.status}
                </Badge>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-muted pt-2.5">
                <div className="text-xs tabular-nums text-forest-700">
                  On hand:{" "}
                  <strong className="font-bold text-foreground">
                    {row.onHand} {row.unit}
                  </strong>{" "}
                  · Min {row.keepAtLeast} {row.unit}
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => onRowAction?.(row)}
                  className="text-xs"
                >
                  {actionLabel}
                </Button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Tablet & Desktop sortable table (md+) */}
      <div
        className={`overflow-x-auto rounded-[20px] border border-border bg-input-background ${
          view === "table" ? "block" : view === "cards" ? "hidden" : "hidden md:block"
        }`}
      >
        <div className="min-w-[680px]">
          <div className="grid h-12 grid-cols-[minmax(180px,2fr)_1fr_1fr_1fr_1.2fr_110px] items-center border-b border-border bg-background px-4">
            {columns.map((col) => {
              const active = sortKey === col.key
              const arrow = active ? (sortDir === 1 ? "↑" : "↓") : "↕"
              return (
                <button
                  key={col.key}
                  type="button"
                  onClick={() => toggleSort(col.key)}
                  className={`flex h-12 items-center gap-1.5 text-left text-xs font-bold outline-none focus-visible:ring-3 focus-visible:ring-accent ${
                    active ? "text-primary" : "text-forest-700 hover:text-primary"
                  }`}
                >
                  <span>{col.label}</span>
                  <span className="tabular-nums">{arrow}</span>
                </button>
              )
            })}
            <span />
          </div>

          {filteredAndSorted.length === 0 ? (
            <div className="p-8 text-center text-sm text-forest-700">
              No items match. Try a different filter.
            </div>
          ) : (
            filteredAndSorted.map((row) => (
              <div
                key={row.id}
                className="grid min-h-[60px] grid-cols-[minmax(180px,2fr)_1fr_1fr_1fr_1.2fr_110px] items-center border-t border-muted px-4 py-2 transition-colors hover:bg-surface"
              >
                <span className="truncate pr-2 text-sm font-semibold text-foreground">
                  {row.name}
                </span>
                <span className="truncate text-sm text-muted-foreground">{row.location}</span>
                <span className="text-sm tabular-nums text-foreground">
                  {row.onHand} {row.unit}
                </span>
                <span className="text-sm tabular-nums text-forest-700">
                  {row.keepAtLeast} {row.unit}
                </span>
                <div>
                  <Badge variant={STOCK_BADGE_VARIANT[row.status]} dot>
                    {row.status}
                  </Badge>
                </div>
                <div className="justify-self-end">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onRowAction?.(row)}
                    className="px-3.5 text-xs"
                  >
                    {actionLabel}
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
