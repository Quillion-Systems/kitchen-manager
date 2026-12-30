// The title row of a table or a list with columns. Titles with a `sortKey` are
// buttons that sort by it. Give it the same grid columns as the rows, through
// `className`, so the two line up.

export type TableColumn<K extends string = string> = {
  label: string
  // Left out, the title is plain text.
  sortKey?: K
  align?: "left" | "right"
  // Say, for a column only some widths have room for.
  className?: string
}

export type TableHeaderProps<K extends string = string> = {
  columns: ReadonlyArray<TableColumn<K>>
  // The column sorted by, if it's one of these.
  sortKey?: K | null
  // 1 is ascending.
  sortDir?: 1 | -1
  onSort?: (key: K) => void
  className?: string
}

export function TableHeader<K extends string = string>({
  columns,
  sortKey,
  sortDir = 1,
  onSort,
  className,
}: TableHeaderProps<K>) {
  return (
    <div
      className={`h-12 items-center bg-cream-300 text-xs font-bold text-primary ${className ?? ""}`}
    >
      {columns.map(({ label, sortKey: key, align, className: own = "" }) => {
        const side = align === "right" ? "justify-end text-right" : "text-left"
        if (!key) {
          return (
            <span key={label} className={`flex ${side} ${own}`}>
              {label}
            </span>
          )
        }
        const active = sortKey === key
        return (
          <button
            key={label}
            type="button"
            onClick={() => onSort?.(key)}
            className={`flex h-12 items-center gap-1.5 outline-none focus-visible:ring-3 focus-visible:ring-accent focus-visible:ring-inset ${side} ${own} ${
              active ? "text-foreground" : "hover:text-foreground"
            }`}
          >
            <span>{label}</span>
            <span aria-hidden="true" className="tabular-nums">
              {active ? (sortDir === 1 ? "↑" : "↓") : "↕"}
            </span>
            {active ? (
              <span className="sr-only">
                {sortDir === 1 ? "sorted ascending" : "sorted descending"}
              </span>
            ) : null}
          </button>
        )
      })}
    </div>
  )
}
