import type { ReactNode } from "react"
import { Button } from "./button"

export type StepProgressProps = {
  currentStep: number
  totalSteps: number
  stepLabel?: string
  className?: string
}

export function StepProgress({ currentStep, totalSteps, stepLabel, className }: StepProgressProps) {
  const safeTotal = Math.max(1, totalSteps)
  const clamped = Math.min(Math.max(0, currentStep), safeTotal)
  const pct = Math.round((clamped / safeTotal) * 100)

  return (
    <div className={`flex w-full flex-col gap-2.5 ${className ?? ""}`}>
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="font-semibold text-foreground">
          Step {clamped} of {safeTotal}
          {stepLabel ? ` · ${stepLabel}` : ""}
        </span>
        <span className="tabular-nums text-forest-700">{pct}%</span>
      </div>
      <div
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={safeTotal}
        className="grid gap-1.5"
        style={{ gridTemplateColumns: `repeat(${safeTotal}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: safeTotal }, (_, i) => i + 1).map((stepNum) => (
          <span
            key={stepNum}
            className={`h-1.5 rounded-full transition-colors ${
              stepNum <= clamped ? "bg-primary" : "bg-border"
            }`}
          />
        ))}
      </div>
    </div>
  )
}

export type SkeletonProps = {
  showMedia?: boolean
  lines?: number
  className?: string
}

export function Skeleton({ showMedia = true, lines = 2, className }: SkeletonProps) {
  const widths = ["w-[70%]", "w-[40%]", "w-[55%]"]
  return (
    <div
      aria-busy="true"
      aria-live="polite"
      className={`flex w-full animate-pulse items-center gap-3 ${className ?? ""}`}
    >
      {showMedia ? <span className="size-12 shrink-0 rounded-[14px] bg-muted" /> : null}
      <div className="flex flex-1 flex-col gap-2">
        {Array.from({ length: Math.max(1, lines) }, (_, i) => i + 1).map((lineNum) => (
          <span
            key={lineNum}
            className={`h-3 rounded-full bg-muted ${widths[(lineNum - 1) % widths.length]}`}
          />
        ))}
      </div>
    </div>
  )
}

export type EmptyStateCardProps = {
  icon?: ReactNode
  title: string
  description?: string
  actionLabel?: string
  onAction?: () => void
  className?: string
}

export function EmptyStateCard({
  icon = "✱",
  title,
  description,
  actionLabel,
  onAction,
  className,
}: EmptyStateCardProps) {
  return (
    <div
      className={`flex w-full flex-col items-center gap-3 rounded-3xl bg-background px-6 py-8 text-center ${className ?? ""}`}
    >
      <span
        aria-hidden="true"
        className="flex size-16 items-center justify-center rounded-[20px] bg-soft text-3xl font-extrabold text-primary"
      >
        {icon}
      </span>
      <h3 className="text-lg font-extrabold tracking-tight text-foreground">{title}</h3>
      {description ? (
        <p className="max-w-60 text-sm leading-normal text-muted-foreground">{description}</p>
      ) : null}
      {actionLabel ? (
        <Button variant="primary" size="md" onClick={onAction} className="mt-1 text-sm">
          {actionLabel}
        </Button>
      ) : null}
    </div>
  )
}
