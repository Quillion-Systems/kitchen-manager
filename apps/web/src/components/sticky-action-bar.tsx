import type { ReactNode } from "react"
import { Button } from "./button"

export type StickyActionBarProps = {
  eyebrow: ReactNode
  value: ReactNode
  actionLabel: string
  onAction?: () => void
  disabled?: boolean
  loading?: boolean
  className?: string
}

export function StickyActionBar({
  eyebrow,
  value,
  actionLabel,
  onAction,
  disabled,
  loading,
  className,
}: StickyActionBarProps) {
  return (
    <div
      className={`flex w-full items-center justify-between gap-3 rounded-3xl border border-border bg-surface py-3 pr-3 pl-4 shadow-lg sm:pl-5 ${className ?? ""}`}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-xs text-forest-700">{eyebrow}</span>
        <span className="truncate text-md font-semibold tabular-nums text-foreground">{value}</span>
      </div>
      <Button
        variant="primary"
        size="lg"
        onClick={onAction}
        disabled={disabled}
        loading={loading}
        className="shrink-0"
      >
        {actionLabel}
      </Button>
    </div>
  )
}
