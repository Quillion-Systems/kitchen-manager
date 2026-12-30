import { isGone, type PlanEntryRow, planEntryDetail } from "@kitchen-manager/powersync"
import { ChefHat, NotebookPen, Package } from "lucide-react"
import { useState } from "react"
import { ActionMenu } from "./action-menu"

// One thing on the meal plan: a recipe, a product or a note. EntryRow is the
// roomy version for a day; EntryBlock fits a column of the week board.

export const ENTRY_ICONS = { recipe: ChefHat, product: Package, note: NotebookPen }

export type EntryActions = {
  // Moves the entry at `index` up (-1) or down (+1) within its meal.
  onMove: (entries: PlanEntryRow[], index: number, delta: -1 | 1) => void
  onRemove: (entry: PlanEntryRow) => void
  // Opens the entry's recipe or product. Never called for notes.
  onOpenEntry?: (entry: PlanEntryRow) => void
}

export type EntryProps = EntryActions & {
  // Everything in the same meal, in order, and which of them this is.
  entries: PlanEntryRow[]
  index: number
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
      onClick={() => onOpenEntry(entry)}
      className={`rounded-sm text-left font-bold underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-accent ${className}`}
    >
      {entry.display_name}
    </button>
  )
}

function EntryMenu({
  entries,
  index,
  onMove,
  onRemove,
  align = "end",
  small = false,
}: EntryProps & { align?: "start" | "end"; small?: boolean }) {
  const entry = entries[index]
  if (!entry) return null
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
        ...(entries.length > 1
          ? [
              {
                label: "Move up",
                onSelect: () => onMove(entries, index, -1),
                disabled: index === 0,
              },
              {
                label: "Move down",
                onSelect: () => onMove(entries, index, 1),
                disabled: index === entries.length - 1,
              },
              { type: "divider" as const },
            ]
          : []),
        { label: "Remove", destructive: true, onSelect: () => onRemove(entry) },
      ]}
    />
  )
}

export function EntryRow(props: EntryProps) {
  const entry = props.entries[props.index]
  if (!entry) return null
  const detail = planEntryDetail(entry)
  return (
    <li
      className={`flex items-center gap-3 text-foreground ${entry.kind === "note" ? "min-h-13 py-1" : "py-2"}`}
    >
      {entry.kind === "note" ? null : <EntryImage src={entry.image_url} kind={entry.kind} />}
      <div className="flex min-w-0 flex-1 flex-col items-start">
        <EntryName
          entry={entry}
          onOpenEntry={props.onOpenEntry}
          className="max-w-full text-base leading-snug [overflow-wrap:anywhere]"
        />
        {detail ? (
          <span className="text-sm tabular-nums text-muted-foreground">{detail}</span>
        ) : null}
      </div>
      <EntryMenu {...props} />
    </li>
  )
}

const BLOCK = {
  recipe: "border-soft bg-soft",
  product: "border-border bg-input-background",
  note: "border-dashed border-input",
}

// `menuAlign` keeps the menu of the first columns from running off the board.
export function EntryBlock({ menuAlign, ...props }: EntryProps & { menuAlign?: "start" | "end" }) {
  const entry = props.entries[props.index]
  if (!entry) return null
  // An entry whose recipe or product is gone keeps the icon of what it was.
  const kind = isGone(entry) ? (entry.recipe_id ? "recipe" : "product") : entry.kind
  const Icon = ENTRY_ICONS[kind]
  const fallback = { recipe: "Recipe", product: "Product", note: "Note" }[kind]
  return (
    <li
      className={`group relative rounded-xl border-[1.5px] px-2.5 py-2 text-foreground ${BLOCK[entry.kind]}`}
    >
      <EntryName
        entry={entry}
        onOpenEntry={props.onOpenEntry}
        className="block text-sm leading-snug [overflow-wrap:anywhere]"
      />
      <span className="mt-0.5 flex items-center gap-1 text-xs tabular-nums text-forest-700">
        <Icon aria-hidden="true" className="size-3 shrink-0" />
        <span className="min-w-0">{planEntryDetail(entry) ?? fallback}</span>
      </span>
      {/* Touch screens have no hover, so the menu button always shows there. */}
      <span className="absolute top-1 right-1 opacity-0 transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100">
        <EntryMenu {...props} align={menuAlign} small />
      </span>
    </li>
  )
}
