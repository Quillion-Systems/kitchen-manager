import type { HTMLAttributes, ReactNode } from "react"

// A small label + value tile ("PREP / 15 min"). Renders a <dt>/<dd> pair, so
// place it inside a <dl>. The optional `action` slot sits on the right, e.g. a
// Stepper for the servings tile. Unlike StatCard (a fixed-width dashboard
// metric), this fills its grid cell, so it works in responsive facts grids.
export type FactTileProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  label: ReactNode
  value: ReactNode
  // Small leading icon inside the value, e.g. a clock for a duration.
  icon?: ReactNode
  action?: ReactNode
}

export function FactTile({ label, value, icon, action, className, ...rest }: FactTileProps) {
  return (
    <div
      className={`flex items-center justify-between gap-2 rounded-2xl bg-input-background px-4 py-3 ${className ?? ""}`}
      {...rest}
    >
      <div className="flex min-w-0 flex-col gap-0.5">
        <dt className="text-2xs font-normal uppercase tracking-[0.06em] text-forest-700">
          {label}
        </dt>
        <dd className="flex items-center gap-1.5 text-sm font-bold tabular-nums text-foreground [&_svg]:size-4 [&_svg]:text-muted-foreground">
          {icon}
          {value}
        </dd>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  )
}
