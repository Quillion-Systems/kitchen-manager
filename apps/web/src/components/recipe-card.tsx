import { Play } from "lucide-react"
import { Badge } from "./badge"
import { Button } from "./button"

export type RecipeCardProps = {
  eyebrow?: string
  title: string
  tagLabel?: string
  prepTime: string
  cookTime: string
  yieldLabel: string
  imageUrl?: string
  imageCaption?: string
  primaryActionLabel?: string
  onPrimaryAction?: () => void
  secondaryActionLabel?: string
  onSecondaryAction?: () => void
  className?: string
}

export function RecipeCard({
  eyebrow = "Dinner · Weeknight",
  title,
  tagLabel = "✱ All in pantry",
  prepTime,
  cookTime,
  yieldLabel,
  imageUrl,
  imageCaption = "recipe photo",
  primaryActionLabel = "Cook now",
  onPrimaryAction,
  secondaryActionLabel = "Plan",
  onSecondaryAction,
  className,
}: RecipeCardProps) {
  return (
    <article
      className={`flex w-full flex-col overflow-hidden rounded-3xl border border-border bg-surface transition-shadow hover:shadow-lg ${className ?? ""}`}
    >
      <div className="relative flex h-48 items-start justify-between bg-soft p-3.5">
        {imageUrl ? (
          <img src={imageUrl} alt="" className="absolute inset-0 size-full object-cover" />
        ) : null}
        <span className="relative rounded-md bg-background px-2 py-0.5 text-2xs tabular-nums text-foreground">
          {imageCaption}
        </span>
        {tagLabel ? (
          <Badge variant="primary" className="relative">
            {tagLabel}
          </Badge>
        ) : null}
      </div>

      <div className="flex flex-col gap-3 p-5">
        {eyebrow ? (
          <span className="text-2xs uppercase tracking-[0.06em] tabular-nums text-forest-700">
            {eyebrow}
          </span>
        ) : null}
        <h3 className="text-xl font-extrabold leading-tight tracking-tight text-foreground">
          {title}
        </h3>

        <dl className="grid grid-cols-3 gap-2 rounded-2xl bg-background p-3">
          <div className="flex flex-col gap-0.5">
            <dt className="text-2xs text-forest-700">Prep</dt>
            <dd className="text-sm font-medium tabular-nums text-foreground">{prepTime}</dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="text-2xs text-forest-700">Cook</dt>
            <dd className="text-sm font-medium tabular-nums text-foreground">{cookTime}</dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="text-2xs text-forest-700">Servings</dt>
            <dd className="text-sm font-medium tabular-nums text-foreground">{yieldLabel}</dd>
          </div>
        </dl>

        <div className="flex flex-wrap gap-2">
          <Button variant="primary" size="md" onClick={onPrimaryAction} className="flex-1 text-sm">
            {primaryActionLabel}
          </Button>
          {secondaryActionLabel ? (
            <Button
              variant="white"
              size="md"
              onClick={onSecondaryAction}
              className="border-input px-5 text-sm text-primary"
            >
              {secondaryActionLabel}
            </Button>
          ) : null}
        </div>
      </div>
    </article>
  )
}

export type MediaRowProps = {
  title: string
  subtitle: string
  thumbnailUrl?: string
  onPlay?: () => void
  className?: string
}

export function MediaRow({ title, subtitle, thumbnailUrl, onPlay, className }: MediaRowProps) {
  return (
    <button
      type="button"
      onClick={onPlay}
      className={`flex w-full items-center gap-3.5 rounded-3xl border border-border bg-surface p-2.5 text-left transition-colors hover:bg-background focus-visible:ring-3 focus-visible:ring-accent focus-visible:outline-none ${className ?? ""}`}
    >
      <div className="relative flex h-[72px] w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-forest-400">
        {thumbnailUrl ? (
          <img src={thumbnailUrl} alt="" className="absolute inset-0 size-full object-cover" />
        ) : null}
        <span className="relative flex size-8 items-center justify-center rounded-full bg-surface text-primary">
          <Play className="ml-0.5 size-3.5 fill-current" />
        </span>
      </div>
      <div className="flex min-w-0 flex-col gap-0.5 pr-2">
        <span className="truncate text-sm font-bold text-foreground">{title}</span>
        <span className="truncate text-xs tabular-nums text-forest-700">{subtitle}</span>
      </div>
    </button>
  )
}
