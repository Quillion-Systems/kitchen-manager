import { Check, Plus } from "lucide-react"
import { Badge, type BadgeProps } from "./badge"
import { Button } from "./button"

export type CollectionTagOption = {
  value: string
  label: string
}

export type CollectionCardProps = {
  title: string
  subtitle: string
  imageUrl?: string
  imageLabel?: string
  statusLabel?: string
  statusVariant?: BadgeProps["variant"]
  pinned?: boolean
  onTogglePinned?: () => void
  tags?: ReadonlyArray<CollectionTagOption>
  selectedTag?: string
  onSelectTag?: (value: string) => void
  className?: string
}

export function CollectionCard({
  title,
  subtitle,
  imageUrl,
  imageLabel = "cookbook cover",
  statusLabel = "6 cookable now",
  statusVariant = "success",
  pinned = false,
  onTogglePinned,
  tags = [],
  selectedTag,
  onSelectTag,
  className,
}: CollectionCardProps) {
  return (
    <article
      className={`flex w-full flex-col overflow-hidden rounded-3xl border border-border bg-surface transition-shadow hover:shadow-lg ${className ?? ""}`}
    >
      <div className="relative flex h-48 items-start justify-between bg-forest-400 p-3.5">
        {imageUrl ? (
          <img src={imageUrl} alt="" className="absolute inset-0 size-full object-cover" />
        ) : null}
        <span className="relative rounded-md bg-background px-2 py-0.5 text-2xs tabular-nums text-foreground">
          {imageLabel}
        </span>
        {onTogglePinned ? (
          <button
            type="button"
            onClick={onTogglePinned}
            aria-label={pinned ? `Unpin ${title}` : `Pin ${title}`}
            aria-pressed={pinned}
            className={`relative inline-flex size-10 items-center justify-center rounded-full text-lg font-extrabold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-accent ${
              pinned ? "bg-primary text-accent" : "bg-surface text-forest-400 hover:text-primary"
            }`}
          >
            ✱
          </button>
        ) : null}
      </div>

      <div className="flex flex-col gap-2.5 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-extrabold tracking-tight text-foreground">{title}</h3>
          {statusLabel ? (
            <Badge variant={statusVariant} dot>
              {statusLabel}
            </Badge>
          ) : null}
        </div>
        <p className="text-sm tabular-nums text-muted-foreground">{subtitle}</p>
        {tags.length > 0 ? (
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {tags.map((tag) => {
              const active = tag.value === selectedTag
              return (
                <button
                  key={tag.value}
                  type="button"
                  onClick={() => onSelectTag?.(tag.value)}
                  className={`rounded-full border-[1.5px] border-primary px-3 py-1.5 text-xs font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-accent ${
                    active ? "bg-primary text-accent" : "bg-transparent text-primary hover:bg-soft"
                  }`}
                >
                  {tag.label}
                </button>
              )
            })}
          </div>
        ) : null}
      </div>
    </article>
  )
}

export type PantryItemSuggestion = {
  id: string
  name: string
  note: string
  quantity: string
  imageUrl?: string
  added?: boolean
}

export type PantryQuickAddListProps = {
  eyebrow?: string
  items: ReadonlyArray<PantryItemSuggestion>
  onToggleItem?: (id: string) => void
  className?: string
}

export function PantryQuickAddList({
  eyebrow = "Use soon · Add to meal plan",
  items,
  onToggleItem,
  className,
}: PantryQuickAddListProps) {
  return (
    <div
      className={`flex w-full flex-col gap-1 rounded-3xl border border-border bg-surface p-2.5 ${className ?? ""}`}
    >
      {eyebrow ? (
        <div className="px-3.5 pt-3 pb-1.5 text-xs uppercase tracking-[0.06em] text-forest-700">
          {eyebrow}
        </div>
      ) : null}
      {items.map((item) => (
        <div
          key={item.id}
          className="grid grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-3 rounded-[20px] p-2.5 transition-colors hover:bg-background sm:grid-cols-[72px_minmax(0,1fr)_auto] sm:gap-3.5"
        >
          <div className="size-14 overflow-hidden rounded-2xl bg-soft sm:size-[72px]">
            {item.imageUrl ? (
              <img src={item.imageUrl} alt="" className="size-full object-cover" />
            ) : null}
          </div>
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="truncate text-base font-bold text-foreground">{item.name}</span>
            <span className="line-clamp-2 text-xs leading-snug text-forest-700">{item.note}</span>
            <span className="text-sm font-medium tabular-nums text-foreground">
              {item.quantity}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onToggleItem?.(item.id)}
            aria-label={item.added ? `Remove ${item.name}` : `Queue ${item.name}`}
            aria-pressed={item.added}
            className={`inline-flex size-10 shrink-0 items-center justify-center rounded-full transition-colors outline-none focus-visible:ring-3 focus-visible:ring-accent ${
              item.added
                ? "bg-primary text-accent"
                : "bg-accent text-accent-foreground hover:bg-lime-600"
            }`}
          >
            {item.added ? <Check className="size-4 stroke-[2.75]" /> : <Plus className="size-5" />}
          </button>
        </div>
      ))}
    </div>
  )
}

export type PlannedMealCardProps = {
  eyebrow?: string
  slotLabel?: string
  title: string
  prepTime: string
  cookTime: string
  pantryMatch: string
  primaryActionLabel?: string
  onPrimaryAction?: () => void
  secondaryActionLabel?: string
  onSecondaryAction?: () => void
  className?: string
}

export function PlannedMealCard({
  eyebrow = "Tonight’s dinner",
  slotLabel = "Thu · Dinner",
  title,
  prepTime,
  cookTime,
  pantryMatch,
  primaryActionLabel = "Start cooking",
  onPrimaryAction,
  secondaryActionLabel = "Swap recipe",
  onSecondaryAction,
  className,
}: PlannedMealCardProps) {
  return (
    <article
      className={`flex w-full flex-col gap-4 rounded-3xl bg-primary p-5 text-cream-50 ${className ?? ""}`}
    >
      <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
        <span className="uppercase tracking-[0.06em] text-forest-400">{eyebrow}</span>
        {slotLabel ? <span className="text-soft">{slotLabel}</span> : null}
      </div>
      <h3 className="text-xl font-extrabold tracking-tight text-cream-50">{title}</h3>
      <dl className="grid grid-cols-3 gap-2.5 rounded-[20px] bg-background p-3.5 text-foreground">
        <div className="flex flex-col gap-0.5">
          <dt className="text-2xs text-forest-700">Prep</dt>
          <dd className="text-sm font-bold tabular-nums">{prepTime}</dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className="text-2xs text-forest-700">Cook</dt>
          <dd className="text-sm font-semibold tabular-nums">{cookTime}</dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className="text-2xs text-forest-700">Pantry</dt>
          <dd className="text-sm font-bold tabular-nums">{pantryMatch}</dd>
        </div>
      </dl>
      <div className="flex flex-wrap gap-2">
        <Button variant="accent" size="md" onClick={onPrimaryAction} className="flex-1 text-sm">
          {primaryActionLabel}
        </Button>
        <button
          type="button"
          onClick={onSecondaryAction}
          className="h-12 flex-1 rounded-full border-[1.5px] border-forest-700 bg-transparent px-4 text-sm font-semibold text-cream-50 transition-colors hover:border-soft focus-visible:ring-3 focus-visible:ring-accent focus-visible:outline-none"
        >
          {secondaryActionLabel}
        </button>
      </div>
    </article>
  )
}
