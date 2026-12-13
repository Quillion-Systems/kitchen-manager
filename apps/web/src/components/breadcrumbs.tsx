import { ChevronLeft, ChevronRight } from "lucide-react"

export type BreadcrumbItem = {
  id: string
  label: string
  href?: string
  onClick?: () => void
}

export type BreadcrumbsProps = {
  items: ReadonlyArray<BreadcrumbItem>
  separator?: "slash" | "chevron"
  // Collapses to a single "← Parent" back-crumb pill below `sm` for mobile screens.
  mobileBackCrumb?: boolean
  // Forces the compact mobile back-crumb pill at any viewport width.
  compact?: boolean
  className?: string
}

export function Breadcrumbs({
  items,
  separator = "slash",
  mobileBackCrumb = true,
  compact = false,
  className,
}: BreadcrumbsProps) {
  if (items.length === 0) return null
  const parentItem = items.length >= 2 ? items[items.length - 2] : items[0]
  const showBackPill = (compact || mobileBackCrumb) && parentItem && items.length > 1

  return (
    <nav aria-label="Breadcrumb" className={`w-full ${className ?? ""}`}>
      {showBackPill ? (
        <button
          type="button"
          onClick={parentItem.onClick}
          className={`inline-flex h-11 items-center gap-1.5 rounded-full bg-muted pr-4 pl-2.5 text-sm font-semibold text-primary transition-colors hover:bg-border focus-visible:ring-3 focus-visible:ring-accent focus-visible:outline-none ${
            compact ? "" : "sm:hidden"
          }`}
        >
          <ChevronLeft className="size-4 shrink-0" />
          <span className="truncate">{parentItem.label}</span>
        </button>
      ) : null}

      {!compact ? (
        <ol
          className={`${
            mobileBackCrumb && items.length > 1 ? "hidden sm:flex" : "flex"
          } flex-wrap items-center gap-2 text-sm`}
        >
          {items.map((item, idx) => {
            const isLast = idx === items.length - 1
            return (
              <li key={item.id} className="inline-flex items-center gap-2">
                {isLast ? (
                  <span aria-current="page" className="font-bold text-foreground">
                    {item.label}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={item.onClick}
                    className="rounded-md py-1 text-forest-700 transition-colors hover:text-primary hover:underline focus-visible:ring-3 focus-visible:ring-accent focus-visible:outline-none"
                  >
                    {item.label}
                  </button>
                )}
                {!isLast ? (
                  separator === "chevron" ? (
                    <ChevronRight aria-hidden="true" className="size-3.5 text-forest-400" />
                  ) : (
                    <span aria-hidden="true" className="text-forest-400">
                      /
                    </span>
                  )
                ) : null}
              </li>
            )
          })}
        </ol>
      ) : null}
    </nav>
  )
}
