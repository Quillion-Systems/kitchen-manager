import { ChevronLeft, ChevronRight } from "lucide-react"
import { IconButton } from "./icon-button"

export type PaginationProps = {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
  className?: string
}

export function Pagination({ page, totalPages, onPageChange, className }: PaginationProps) {
  const safeTotal = Math.max(1, totalPages)
  const current = Math.min(Math.max(1, page), safeTotal)
  const pages = buildPageNumbers(current, safeTotal)

  return (
    <nav aria-label="Pagination" className={`inline-flex items-center gap-1.5 ${className ?? ""}`}>
      <IconButton
        variant="white"
        size="sm"
        aria-label="Previous page"
        disabled={current <= 1}
        onClick={() => onPageChange(current - 1)}
        className="size-10 border-input"
      >
        <ChevronLeft />
      </IconButton>

      {/* Compact mobile page indicator */}
      <span className="px-2 text-sm font-semibold tabular-nums text-primary sm:hidden">
        {current} / {safeTotal}
      </span>

      {/* Full page pills from sm and up */}
      <div className="hidden items-center gap-1 sm:flex">
        {pages.map((entry) =>
          typeof entry === "string" ? (
            <span
              key={entry}
              aria-hidden="true"
              className="inline-flex size-10 items-center justify-center text-sm text-muted-foreground"
            >
              …
            </span>
          ) : (
            <button
              key={entry}
              type="button"
              onClick={() => onPageChange(entry)}
              aria-current={entry === current ? "page" : undefined}
              className={`inline-flex size-10 items-center justify-center rounded-full text-sm font-semibold tabular-nums transition-colors outline-none focus-visible:ring-3 focus-visible:ring-accent ${
                entry === current ? "bg-primary text-accent" : "text-primary hover:bg-muted"
              }`}
            >
              {entry}
            </button>
          ),
        )}
      </div>

      <IconButton
        variant="white"
        size="sm"
        aria-label="Next page"
        disabled={current >= safeTotal}
        onClick={() => onPageChange(current + 1)}
        className="size-10 border-input"
      >
        <ChevronRight />
      </IconButton>
    </nav>
  )
}

function buildPageNumbers(
  current: number,
  total: number,
): Array<number | "ellipsis-start" | "ellipsis-end"> {
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1)
  if (current <= 3) return [1, 2, 3, 4, "ellipsis-end", total]
  if (current >= total - 2) return [1, "ellipsis-start", total - 3, total - 2, total - 1, total]
  return [1, "ellipsis-start", current - 1, current, current + 1, "ellipsis-end", total]
}
