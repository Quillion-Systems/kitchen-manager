import { SlidersHorizontal } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useEffect, useRef, useState } from "react"
import { Button } from "./button"
import { Checkbox } from "./checkbox"
import { IconButton } from "./icon-button"
import { ENTER, EXIT } from "./motion"
import { SegmentedControl } from "./segmented-control"
import { Sheet } from "./sheet"

// Sort order and tag filter for the product list, behind one button. A popover
// from `md`, a bottom sheet on phones. Tags are checkboxes: pick several to see
// products that have any of them.

export type ProductSort = "name" | "tags" | "place" | "stock" | "expiry" | "newest"

const SORT_OPTIONS: { value: ProductSort; label: string }[] = [
  { value: "name", label: "Name" },
  { value: "place", label: "Place" },
  { value: "expiry", label: "Expiry" },
  { value: "newest", label: "Newest" },
]

const POPOVER_WIDTH = 384

export type ProductTagOption = {
  name: string
  // How many products have it.
  count: number
}

export type ProductFiltersProps = {
  sort: ProductSort
  onSortChange: (sort: ProductSort) => void
  tags: ReadonlyArray<ProductTagOption>
  selectedTags: ReadonlyArray<string>
  onToggleTag: (tag: string) => void
  // Where things are kept, and "Out" for what isn't there.
  places: ReadonlyArray<ProductTagOption>
  selectedPlaces: ReadonlyArray<string>
  onTogglePlace: (place: string) => void
  // Clears the places and the tags.
  onClear: () => void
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
  places,
  selectedPlaces,
  onTogglePlace,
  onClear,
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
    if (open !== "popover") return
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

  const active = selectedTags.length + selectedPlaces.length
  const activeLabel = `${active} filter${active === 1 ? "" : "s"}`

  const result = `Show ${resultCount} ${resultCount === 1 ? "item" : "items"}`
  const body = (
    <>
      <div className="flex flex-col gap-2">
        <h2 className="text-sm font-bold text-foreground">Sort by</h2>
        <SegmentedControl value={sort} onValueChange={onSortChange} options={SORT_OPTIONS} />
      </div>
      <div className="flex min-h-0 flex-col gap-1">
        <div className="flex min-h-9 items-center justify-between">
          <h2 className="text-sm font-bold text-foreground">Where it's kept</h2>
          {active ? (
            <Button variant="ghost" size="sm" onClick={onClear}>
              Clear
            </Button>
          ) : null}
        </div>
        <div
          data-scroll
          className="-mx-2 flex min-h-0 touch-pan-y flex-col overflow-y-auto overscroll-contain px-0.5 max-md:max-h-[42dvh]"
        >
          <Options options={places} selected={selectedPlaces} onToggle={onTogglePlace} />
          <h2 className="px-1.5 pt-4 pb-1 text-sm font-bold text-foreground">Tags</h2>
          {tags.length ? (
            <Options options={tags} selected={selectedTags} onToggle={onToggleTag} />
          ) : (
            <p className="px-1.5 text-sm text-muted-foreground">
              Tags you give your food show up here.
            </p>
          )}
        </div>
      </div>
      <Button className="shrink-0" onClick={close}>
        {result}
      </Button>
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
      <AnimatePresence>
        {open === "popover" ? (
          <motion.div key="popover" exit={{ opacity: 0, transition: EXIT }}>
            <button
              type="button"
              aria-label="Close filters"
              data-no-tip
              tabIndex={-1}
              onClick={close}
              className="fixed inset-0 z-40 cursor-default"
            />
            <motion.div
              ref={panelRef}
              role="dialog"
              aria-label="Filter and sort"
              tabIndex={-1}
              initial={{ opacity: 0, y: -6, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ scale: 0.95, transition: EXIT }}
              transition={ENTER}
              style={{ left: shift, width: POPOVER_WIDTH, transformOrigin: "top left" }}
              className="absolute top-full z-50 mt-2 flex max-h-[70dvh] flex-col gap-5 rounded-3xl border border-border bg-surface p-5 shadow-xl outline-none"
            >
              {body}
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
      <Sheet open={open === "sheet"} title="Filter and sort" onClose={close}>
        {body}
      </Sheet>
    </div>
  )
}

function Options({
  options,
  selected,
  onToggle,
}: {
  options: ReadonlyArray<ProductTagOption>
  selected: ReadonlyArray<string>
  onToggle: (name: string) => void
}) {
  return (
    <ul className="flex flex-col">
      {options.map(({ name, count }) => (
        <li key={name} className="flex items-center rounded-xl transition-colors hover:bg-muted">
          <Checkbox
            checked={selected.includes(name)}
            onCheckedChange={() => onToggle(name)}
            className="min-h-11 min-w-0 flex-1 px-2"
          >
            {name}
          </Checkbox>
          <span aria-hidden="true" className="pr-2.5 text-sm tabular-nums text-muted-foreground">
            {count}
          </span>
        </li>
      ))}
    </ul>
  )
}
