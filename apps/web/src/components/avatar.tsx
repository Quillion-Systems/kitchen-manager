import { cva, type VariantProps } from "class-variance-authority"
import type { HTMLAttributes } from "react"
import { Badge, type BadgeProps } from "./badge"

const avatarVariants = cva(
  "relative inline-flex shrink-0 items-center justify-center rounded-full font-sans font-bold select-none",
  {
    variants: {
      size: {
        sm: "size-8 text-xs",
        md: "size-10 text-sm",
        lg: "size-12 text-base",
        xl: "size-16 text-lg",
      },
      tone: {
        primary: "bg-primary text-accent",
        soft: "bg-soft text-soft-foreground",
        sage: "bg-forest-400 text-foreground",
        muted: "bg-muted text-primary",
        accent: "bg-accent text-accent-foreground",
      },
    },
    defaultVariants: {
      size: "md",
      tone: "primary",
    },
  },
)

export type AvatarProps = HTMLAttributes<HTMLSpanElement> &
  VariantProps<typeof avatarVariants> & {
    name?: string
    initials?: string
    src?: string
    alt?: string
    badgeCount?: number
  }

export function getInitials(name?: string, fallback = "?"): string {
  if (!name) return fallback
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const first = parts[0]
  if (!first) return fallback
  if (parts.length === 1) return first.slice(0, 2).toUpperCase()
  const last = parts[parts.length - 1] ?? ""
  return `${first[0] ?? ""}${last[0] ?? ""}`.toUpperCase()
}

export function Avatar({
  size,
  tone,
  name,
  initials,
  src,
  alt = "",
  badgeCount,
  className,
  ...rest
}: AvatarProps) {
  const classes = avatarVariants({ size, tone })
  const merged = className ? `${classes} ${className}` : classes
  const label = initials ?? getInitials(name)

  return (
    <span className={merged} {...rest}>
      {src ? (
        <img src={src} alt={alt || name || ""} className="size-full rounded-full object-cover" />
      ) : (
        <span aria-hidden={alt ? undefined : "true"}>{label}</span>
      )}
      {typeof badgeCount === "number" && badgeCount > 0 ? (
        <span className="absolute -top-0.5 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-surface bg-accent px-1 text-2xs font-extrabold tabular-nums text-accent-foreground">
          {badgeCount}
        </span>
      ) : null}
    </span>
  )
}

export type AvatarGroupItem = {
  id: string
  name?: string
  initials?: string
  src?: string
  tone?: AvatarProps["tone"]
}

export type AvatarGroupProps = {
  items: ReadonlyArray<AvatarGroupItem>
  max?: number
  size?: AvatarProps["size"]
  className?: string
}

const overflowSizeClasses = {
  sm: "size-8 text-2xs",
  md: "size-10 text-xs",
  lg: "size-12 text-sm",
  xl: "size-16 text-base",
} as const

export function AvatarGroup({ items, max = 3, size = "md", className }: AvatarGroupProps) {
  const visible = items.slice(0, max)
  const overflow = items.length - visible.length
  const safeSize = size ?? "md"

  return (
    <div className={`inline-flex items-center ${className ?? ""}`}>
      {visible.map((item, idx) => (
        <Avatar
          key={item.id}
          name={item.name}
          initials={item.initials}
          src={item.src}
          tone={item.tone ?? (idx % 2 === 0 ? "sage" : "primary")}
          size={safeSize}
          className={`ring-2 ring-surface ${idx > 0 ? "-ml-2" : ""}`}
        />
      ))}
      {overflow > 0 ? (
        <span
          className={`-ml-2 inline-flex items-center justify-center rounded-full bg-muted font-bold tabular-nums text-primary ring-2 ring-surface ${overflowSizeClasses[safeSize]}`}
        >
          +{overflow}
        </span>
      ) : null}
    </div>
  )
}

export type HouseholdMember = {
  id: string
  name: string
  initials?: string
  role: string
  statusLabel: string
  statusTone?: BadgeProps["variant"]
  avatarTone?: AvatarProps["tone"]
}

export type HouseholdRosterProps = {
  members: ReadonlyArray<HouseholdMember>
  eyebrow?: string
  className?: string
}

export function HouseholdRoster({
  members,
  eyebrow = "Household · Shared pantry & cookbook",
  className,
}: HouseholdRosterProps) {
  return (
    <div
      className={`w-full rounded-3xl border border-border bg-surface p-5 sm:p-7 ${className ?? ""}`}
    >
      <div className="mb-3 text-xs font-normal uppercase tracking-[0.06em] text-forest-700">
        {eyebrow}
      </div>
      <ul className="divide-y divide-muted">
        {members.map((member) => (
          <li
            key={member.id}
            className="flex min-h-[60px] flex-wrap items-center gap-3 py-3 sm:flex-nowrap"
          >
            <Avatar
              name={member.name}
              initials={member.initials}
              tone={member.avatarTone ?? "primary"}
              size="md"
            />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-bold text-foreground">{member.name}</div>
              <div className="truncate text-xs text-forest-700">{member.role}</div>
            </div>
            <Badge variant={member.statusTone ?? "success"}>{member.statusLabel}</Badge>
          </li>
        ))}
      </ul>
    </div>
  )
}
