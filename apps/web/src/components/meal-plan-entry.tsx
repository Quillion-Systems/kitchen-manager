import { isGone, type PlanEntryRow, planEntryDetail } from "@kitchen-manager/powersync"
import { ArrowRight, ChefHat, NotebookPen, Package, ScrollText, Trash2 } from "lucide-react"
import { useState } from "react"
import { ActionMenu } from "./action-menu"
import { DragGrip } from "./drag-grip"
import { MotionItem } from "./motion"
import { Sheet, SheetActions } from "./sheet"
import { SwipeRow, usePhone } from "./swipe-row"

// One thing on the meal plan: a recipe, a product or a note. EntryRow is the
// roomy version for a day; EntryBlock fits a column of the week board. Both can
// be dragged. On phones a row swipes, and pressing it opens its actions.

export const ENTRY_ICONS = { recipe: ChefHat, product: Package, note: NotebookPen }

export type EntryActions = {
  // Moves the entry at `index` one up or down within its meal, for keyboards.
  onStep: (entries: PlanEntryRow[], index: number, delta: -1 | 1) => void
  onNextDay: (entry: PlanEntryRow) => void
  onRemove: (entry: PlanEntryRow) => void
  // Opens the entry's recipe or product. Never called for notes.
  onOpenEntry?: (entry: PlanEntryRow) => void
}

export type EntryProps = EntryActions & {
  // Everything in the same meal, in order, and which of them this is.
  entries: PlanEntryRow[]
  index: number
  // The entry being dragged, which leaves a gap where it would land.
  heldId?: string | null
}

// The picture of a recipe or product. Without one, or when it fails to load, an
// icon takes its place. Decorative: the name is always next to it.
export function EntryImage({ src, kind }: { src: string | null; kind: "recipe" | "product" }) {
  // The address that failed, so a new `src` gets its own try.
  const [failed, setFailed] = useState<string | null>(null)
  const Icon = ENTRY_ICONS[kind]
  if (src && src !== failed) {
    return (
      <img
        src={src}
        alt=""
        draggable={false}
        loading="lazy"
        onError={() => setFailed(src)}
        className="size-14 shrink-0 rounded-xl border border-border bg-input-background object-cover"
      />
    )
  }
  return (
    <span
      aria-hidden="true"
      className={`grid size-14 shrink-0 place-items-center rounded-xl text-primary ${kind === "recipe" ? "bg-soft" : "bg-muted"}`}
    >
      <Icon className="size-5" />
    </span>
  )
}

function EntryName({
  entry,
  onOpenEntry,
  className,
}: {
  entry: PlanEntryRow
  onOpenEntry?: (entry: PlanEntryRow) => void
  className: string
}) {
  if (entry.kind === "note") {
    return <span className={`font-medium ${className}`}>{entry.display_name}</span>
  }
  if (!onOpenEntry) return <span className={`font-bold ${className}`}>{entry.display_name}</span>
  return (
    <button
      type="button"
      // Pressing opens it; dragging from it moves the row.
      data-row
      onClick={() => onOpenEntry(entry)}
      className={`rounded-sm text-left font-bold underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-accent ${className}`}
    >
      {entry.display_name}
    </button>
  )
}

function EntryMenu({
  entry,
  onNextDay,
  onRemove,
  align = "end",
  small = false,
}: Pick<EntryActions, "onNextDay" | "onRemove"> & {
  entry: PlanEntryRow
  align?: "start" | "end"
  small?: boolean
}) {
  return (
    <ActionMenu
      label={`Options for ${entry.display_name}`}
      align={align}
      className={`shrink-0 [&_[role=menu]]:z-30 [&>button]:border-transparent [&>button]:hover:bg-muted ${
        small
          ? "[&>button]:size-7 [&>button]:bg-surface [&>button]:text-sm"
          : "[&>button]:bg-transparent"
      }`}
      items={[
        { label: "Move to the next day", onSelect: () => onNextDay(entry) },
        { label: "Remove", destructive: true, onSelect: () => onRemove(entry) },
      ]}
    />
  )
}

export function EntryRow({
  entries,
  index,
  heldId,
  onStep,
  onNextDay,
  onRemove,
  onOpenEntry,
}: EntryProps) {
  const phone = usePhone()
  const [open, setOpen] = useState(false)
  const entry = entries[index]
  if (!entry) return null
  const { kind, display_name: name } = entry
  const detail = planEntryDetail(entry)
  const image = kind === "note" ? null : <EntryImage src={entry.image_url} kind={kind} />
  const under = detail ? (
    <span className="text-sm tabular-nums text-muted-foreground">{detail}</span>
  ) : null
  const grip = (
    <DragGrip
      name={name}
      onMove={(delta) => onStep(entries, index, delta)}
      className="max-md:-mr-2 md:mr-1 md:-ml-2"
    />
  )
  const then = (run: () => void) => () => {
    setOpen(false)
    run()
  }

  return (
    <MotionItem
      index={index}
      order={index}
      data-drag-id={entry.id}
      className={`border-t border-border text-foreground select-none first:border-t-0 md:cursor-grab ${
        heldId === entry.id ? "rounded-2xl border-transparent bg-muted *:invisible" : ""
      }`}
    >
      <SwipeRow
        inset
        start={[
          {
            label: "Next day",
            icon: ArrowRight,
            tone: "go",
            removes: true,
            onSelect: () => onNextDay(entry),
          },
        ]}
        end={[
          {
            label: "Remove",
            icon: Trash2,
            tone: "delete",
            removes: true,
            onSelect: () => onRemove(entry),
          },
        ]}
        className={`flex items-center gap-3 bg-surface md:gap-1 ${kind === "note" ? "min-h-13 py-1" : "py-2"}`}
      >
        {phone ? (
          <>
            <button
              type="button"
              data-row
              aria-haspopup="dialog"
              onClick={() => setOpen(true)}
              className="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-xl text-left outline-none focus-visible:ring-3 focus-visible:ring-accent"
            >
              {image}
              <span className="flex min-w-0 flex-1 flex-col">
                <span
                  className={`text-base leading-snug [overflow-wrap:anywhere] ${kind === "note" ? "font-medium" : "font-bold"}`}
                >
                  {name}
                </span>
                {under}
              </span>
            </button>
            {/* By the thumb. On wide screens it's first, away from the menu. */}
            {grip}
          </>
        ) : (
          <>
            {grip}
            <div className="flex min-w-0 flex-1 items-center gap-3">
              {image}
              <div className="flex min-w-0 flex-1 flex-col items-start">
                <EntryName
                  entry={entry}
                  onOpenEntry={onOpenEntry}
                  className="max-w-full text-base leading-snug [overflow-wrap:anywhere]"
                />
                {under}
              </div>
            </div>
            <EntryMenu entry={entry} onNextDay={onNextDay} onRemove={onRemove} />
          </>
        )}
      </SwipeRow>
      <Sheet
        open={open}
        title={name}
        description={detail}
        media={image}
        onClose={() => setOpen(false)}
      >
        <SheetActions
          actions={[
            ...(kind !== "note" && onOpenEntry
              ? [
                  {
                    label: kind === "recipe" ? "Open recipe" : "See details",
                    icon: kind === "recipe" ? <ChefHat /> : <ScrollText />,
                    onSelect: then(() => onOpenEntry(entry)),
                  },
                ]
              : []),
            {
              label: "Move to the next day",
              icon: <ArrowRight />,
              onSelect: then(() => onNextDay(entry)),
            },
            {
              label: "Remove",
              icon: <Trash2 />,
              tone: "destructive",
              onSelect: then(() => onRemove(entry)),
            },
          ]}
        />
      </Sheet>
    </MotionItem>
  )
}

const BLOCK = {
  recipe: "border-soft bg-soft",
  product: "border-border bg-input-background",
  note: "border-dashed border-input",
}

// `menuAlign` keeps the menu of the first columns from running off the board.
export function EntryBlock({
  entries,
  index,
  heldId,
  menuAlign,
  onNextDay,
  onRemove,
  onOpenEntry,
}: EntryProps & { menuAlign?: "start" | "end" }) {
  const entry = entries[index]
  if (!entry) return null
  // An entry whose recipe or product is gone keeps the icon of what it was.
  const kind = isGone(entry) ? (entry.recipe_id ? "recipe" : "product") : entry.kind
  const Icon = ENTRY_ICONS[kind]
  const fallback = { recipe: "Recipe", product: "Product", note: "Note" }[kind]
  return (
    <MotionItem
      order={index}
      data-drag-id={entry.id}
      className={`group relative cursor-grab rounded-xl border-[1.5px] px-2.5 py-2 text-foreground select-none ${
        heldId === entry.id
          ? "border-dashed border-input bg-background *:invisible"
          : BLOCK[entry.kind]
      }`}
    >
      <EntryName
        entry={entry}
        onOpenEntry={onOpenEntry}
        className="block text-sm leading-snug [overflow-wrap:anywhere]"
      />
      <span className="mt-0.5 flex items-center gap-1 text-xs tabular-nums text-forest-700">
        <Icon aria-hidden="true" className="size-3 shrink-0" />
        <span className="min-w-0">{planEntryDetail(entry) ?? fallback}</span>
      </span>
      {/* Touch screens have no hover, so the menu button always shows there. */}
      <span className="absolute top-1 right-1 opacity-0 transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100">
        <EntryMenu
          entry={entry}
          onNextDay={onNextDay}
          onRemove={onRemove}
          align={menuAlign}
          small
        />
      </span>
    </MotionItem>
  )
}
