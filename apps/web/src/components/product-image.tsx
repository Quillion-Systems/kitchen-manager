import {
  Apple,
  Beef,
  Carrot,
  Croissant,
  type LucideIcon,
  Milk,
  Package,
  Snowflake,
  Soup,
  SprayCan,
  Wheat,
} from "lucide-react"
import { useState } from "react"

// A product's picture. Without one, or when it fails to load, an icon for the
// product's tags takes its place, so rows and headers keep their shape.
// Decorative: the product's name is always next to it.

export type ProductImageProps = {
  src?: string | null
  // Picks the stand-in icon; the first tag with one wins.
  tags?: ReadonlyArray<string>
  isNonFood?: boolean
  // "sm" for list rows, "lg" for the product page (smaller below `xl`, to leave room for the name).
  size?: "sm" | "lg"
  className?: string
}

const TAG_ICONS: Record<string, LucideIcon> = {
  baking: Wheat,
  bakery: Croissant,
  canned: Soup,
  cleaning: SprayCan,
  dairy: Milk,
  frozen: Snowflake,
  fruit: Apple,
  meat: Beef,
  sauces: Soup,
  vegetables: Carrot,
}

const SIZES = {
  sm: { box: "size-12 rounded-xl", icon: "size-5" },
  lg: { box: "size-16 rounded-2xl xl:size-28 xl:rounded-3xl", icon: "size-7 xl:size-10" },
}

export function ProductImage({
  src,
  tags = [],
  isNonFood = false,
  size = "sm",
  className,
}: ProductImageProps) {
  // The address that failed, so a new `src` gets its own try.
  const [failed, setFailed] = useState<string | null>(null)
  const { box, icon } = SIZES[size]
  const base = `shrink-0 overflow-hidden border border-border ${box} ${className ?? ""}`

  if (src && src !== failed) {
    return (
      <img
        src={src}
        draggable={false}
        alt=""
        onError={() => setFailed(src)}
        className={`bg-input-background object-contain p-1 ${base}`}
      />
    )
  }
  const tagIcon = tags.map((tag) => TAG_ICONS[tag.toLowerCase()]).find(Boolean)
  const Icon = tagIcon ?? (isNonFood ? SprayCan : Package)
  return (
    <span aria-hidden="true" className={`grid place-items-center bg-muted text-forest-700 ${base}`}>
      <Icon strokeWidth={1.75} className={icon} />
    </span>
  )
}
