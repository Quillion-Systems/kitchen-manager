import { SlidersHorizontal, X } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { Button } from "./button"
import { Chip } from "./chip"
import { IconButton } from "./icon-button"
import { SegmentedControl } from "./segmented-control"

// Sort order and tag filter for the product list, behind one button. A popover
// from `md`, a bottom sheet on phones. Picking several tags narrows to products
// that have all of them, so tags that would leave nothing are disabled.

export type ProductSort = "name" | "expiry" | "newest"

const SORT_OPTIONS: { value: ProductSort; label: string }[] = [
  { value: "name", label: "Name" },
  { value: "expiry", label: "Expiry" },
  { value: "newest", label: "Newest" },
]

const POPOVER_WIDTH = 384

export type ProductTagOption = {
  name: string
  // How many of the products shown right now have it.
  count: number
}

export type ProductFiltersProps = {
  sort: ProductSort
  onSortChange: (sort: ProductSort) => void
  tags: ReadonlyArray<ProductTagOption>
  selectedTags: ReadonlyArray<string>
  onToggleTag: (tag: string) => void
  onClearTags: () => void
  resultCount: number
  // Icon-only trigger, for the bar above the tab bar.
  iconOnly?: boolean
  className?: string
}

export function ProductFilters({
  sort,
  onSortChange,
  tags,
  selectedTags,
  onToggleTag,
  onClearTags,
  resultCount,
  iconOnly = false,
  className,
}: ProductFiltersProps) {
  // Where the panel opened: a sheet leaves the page's stacking order, so it can
  // sit above the tab bar.
  const [open, setOpen] = useState<"popover" | "sheet" | null>(null)
  // How far the popover moves left so it stays inside the window.
  const [shift, setShift] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  function close() {
    setOpen(null)
    rootRef.current?.querySelector("button")?.focus()
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: `close` only touches refs and a setter.
  useEffect(() => {
    if (!open) return
    panelRef.current?.focus()
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") close()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open])

  function toggle() {
    if (open) return close()
    const left = rootRef.current?.getBoundingClientRect().left ?? 0
    setShift(Math.min(0, document.documentElement.clientWidth - 16 - POPOVER_WIDTH - left))
    setOpen(window.matchMedia("(min-width: 48rem)").matches ? "popover" : "sheet")
  }

  const active = selectedTags.length
  const activeLabel = `${active} ${active === 1 ? "tag" : "tags"}`

  const panel = (
    <>
      <button
        type="button"
        aria-label="Close filters"
        tabIndex={-1}
        onClick={close}
        className={`fixed inset-0 z-40 cursor-default ${open === "sheet" ? "bg-foreground/50" : ""}`}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-label="Filter and sort"
        tabIndex={-1}
        style={open === "popover" ? { left: shift, width: POPOVER_WIDTH } : undefined}
        className={`z-50 flex flex-col gap-5 rounded-3xl border border-border bg-surface p-5 shadow-xl outline-none ${
          open === "sheet"
            ? "fixed inset-x-2 bottom-2 max-h-[80dvh]"
            : "absolute top-full mt-2 max-h-[60dvh]"
        }`}
      >
        <div className="flex flex-col gap-2">
          <h2 className="text-sm font-bold text-foreground">Sort by</h2>
          <SegmentedControl value={sort} onValueChange={onSortChange} options={SORT_OPTIONS} />
        </div>
        <div className="flex min-h-0 flex-col gap-2">
          <div className="flex min-h-9 items-center justify-between">
            <h2 className="text-sm font-bold text-foreground">Tags</h2>
            {active ? (
              <Button variant="ghost" size="sm" onClick={onClearTags}>
                Clear
              </Button>
            ) : null}
          </div>
          {tags.length ? (
            <div className="-m-1 flex min-h-0 flex-wrap gap-2 overflow-y-auto p-1">
              {tags.map(({ name, count }) => {
                const selected = selectedTags.includes(name)
                return (
                  <Chip
                    key={name}
                    selected={selected}
                    disabled={!selected && count === 0}
                    onToggle={() => onToggleTag(name)}
                  >
                    {name} <span className="font-medium tabular-nums">{count}</span>
                  </Chip>
                )
              })}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Tags you give to products show up here.</p>
          )}
        </div>
        <Button className="shrink-0" onClick={close}>
          {`Show ${resultCount} ${resultCount === 1 ? "product" : "products"}`}
        </Button>
      </div>
    </>
  )

  return (
    <div ref={rootRef} className={`relative shrink-0 ${className ?? ""}`}>
      {iconOnly ? (
        <IconButton
          variant={active ? "primary" : "white"}
          aria-label={active ? `Filter and sort, ${activeLabel} on` : "Filter and sort"}
          aria-haspopup="dialog"
          aria-expanded={!!open}
          onClick={toggle}
        >
          <SlidersHorizontal />
        </IconButton>
      ) : (
        <Button
          variant={active ? "primary" : "white"}
          aria-label={active ? `Filter and sort, ${activeLabel} on` : undefined}
          aria-haspopup="dialog"
          aria-expanded={!!open}
          onClick={toggle}
          className="w-full px-5 text-sm"
        >
          <SlidersHorizontal aria-hidden="true" className="size-4" />
          {active ? activeLabel : "Filter and sort"}
        </Button>
      )}
      {open === "popover" ? panel : null}
      {open === "sheet" ? createPortal(panel, document.body) : null}
    </div>
  )
}

// The tags being filtered by, each with a way to drop it.
export function ActiveProductTags({
  tags,
  onRemove,
}: {
  tags: ReadonlyArray<string>
  onRemove: (tag: string) => void
}) {
  return tags.map((tag) => (
    <button
      key={tag}
      type="button"
      aria-label={`Remove ${tag} filter`}
      onClick={() => onRemove(tag)}
      className="inline-flex h-11 items-center gap-1.5 rounded-full bg-soft pr-3 pl-4 text-sm font-semibold text-soft-foreground outline-none transition-colors hover:bg-forest-300 focus-visible:ring-3 focus-visible:ring-accent"
    >
      {tag}
      <X aria-hidden="true" className="size-3.5" />
    </button>
  ))
}
