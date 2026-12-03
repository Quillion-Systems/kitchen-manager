import { cva, type VariantProps } from "class-variance-authority"
import type { HTMLAttributes, ReactNode } from "react"

// A compact dashboard stat tile — eyebrow label, a prominent metric, and an
// optional "+N vs last week" delta chip. Three tones map 1:1 to the Figma
// Stat card component set (Dark / Light / Accent) so a designer handing over a
// screen can translate instances directly.
const cardVariants = cva(
  "flex w-[260px] flex-col gap-2 rounded-3xl p-5",
  {
    variants: {
      tone: {
        dark: "bg-primary",
        light: "border border-border bg-surface",
        accent: "bg-accent",
      },
    },
    defaultVariants: { tone: "dark" },
  },
)

const labelVariants = cva(
  "text-2xs font-normal uppercase tracking-[0.06em]",
  {
    variants: {
      tone: {
        dark: "text-forest-400",
        light: "text-forest-700",
        accent: "text-primary",
      },
    },
    defaultVariants: { tone: "dark" },
  },
)

const valueVariants = cva(
  "text-4xl font-extrabold leading-[1.1] tracking-[-0.03em]",
  {
    variants: {
      tone: {
        dark: "text-accent",
        light: "text-foreground",
        accent: "text-foreground",
      },
    },
    defaultVariants: { tone: "dark" },
  },
)

const chipVariants = cva(
  "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold",
  {
    variants: {
      tone: {
        dark: "bg-accent text-foreground",
        light: "bg-soft text-primary",
        accent: "bg-primary text-accent",
      },
    },
    defaultVariants: { tone: "dark" },
  },
)

const captionVariants = cva("text-[13px] font-normal leading-[1.35]", {
  variants: {
    tone: {
      dark: "text-forest-200",
      light: "text-muted-foreground",
      accent: "text-foreground",
    },
  },
  defaultVariants: { tone: "dark" },
})

export type StatCardProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> &
  VariantProps<typeof cardVariants> & {
    label: ReactNode
    value: ReactNode
    // When omitted, the delta row disappears entirely (hug layout collapses).
    // Pair `delta` with `caption` — a bare caption or bare delta reads as a
    // missing piece.
    delta?: ReactNode
    caption?: ReactNode
  }

export function StatCard({
  tone,
  label,
  value,
  delta,
  caption,
  className,
  ...rest
}: StatCardProps) {
  const showFooter = delta !== undefined || caption !== undefined
  const classes = cardVariants({ tone })
  const merged = className ? `${classes} ${className}` : classes
  return (
    <div className={merged} {...rest}>
      <div className={labelVariants({ tone })}>{label}</div>
      <div className={valueVariants({ tone })}>{value}</div>
      {showFooter ? (
        <div className="flex items-center gap-2">
          {delta !== undefined ? (
            <span className={chipVariants({ tone })}>{delta}</span>
          ) : null}
          {caption !== undefined ? (
            <span className={captionVariants({ tone })}>{caption}</span>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
