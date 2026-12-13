import { Button } from "./button"

export type TimerState = "running" | "ending-soon" | "overtime"

export type CookingTimerProps = {
  label: string
  remainingSeconds: number
  totalSeconds: number
  className?: string
}

export function getTimerState(remainingSeconds: number): TimerState {
  if (remainingSeconds <= 0) return "overtime"
  if (remainingSeconds <= 180) return "ending-soon"
  return "running"
}

export function formatTimerClock(remainingSeconds: number): string {
  const isOver = remainingSeconds < 0
  const abs = Math.abs(Math.floor(remainingSeconds))
  const mins = String(Math.floor(abs / 60)).padStart(2, "0")
  const secs = String(abs % 60).padStart(2, "0")
  return `${isOver ? "+" : ""}${mins}:${secs}`
}

const TIMER_STYLES: Record<TimerState, { text: string; bar: string; headerBg: string }> = {
  running: {
    text: "text-primary",
    bar: "bg-accent",
    headerBg: "bg-soft",
  },
  "ending-soon": {
    text: "text-amber-700",
    bar: "bg-warning",
    headerBg: "bg-amber-300",
  },
  overtime: {
    text: "text-rust-700",
    bar: "bg-destructive",
    headerBg: "bg-rust-300",
  },
}

export function CookingTimer({
  label,
  remainingSeconds,
  totalSeconds,
  className,
}: CookingTimerProps) {
  const state = getTimerState(remainingSeconds)
  const styles = TIMER_STYLES[state]
  const safeTotal = Math.max(1, totalSeconds)
  const elapsed = Math.min(safeTotal, Math.max(0, safeTotal - remainingSeconds))
  const pct = state === "overtime" ? 100 : Math.round((elapsed / safeTotal) * 100)

  return (
    <div className={`flex w-full flex-col gap-2 ${className ?? ""}`}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="truncate text-sm font-semibold text-foreground">{label}</span>
        <span className={`shrink-0 text-lg font-semibold tabular-nums ${styles.text}`}>
          {formatTimerClock(remainingSeconds)}
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
        <div
          className={`h-full rounded-full transition-[width] duration-300 ${styles.bar}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}

export type CookStepIngredient = {
  amount: string
  name: string
  prepNote?: string
}

export type ActiveCookCardProps = {
  stepLabel: string
  recipeTitle: string
  remainingSeconds: number
  totalSeconds: number
  ingredients: ReadonlyArray<CookStepIngredient>
  actionLabel?: string
  onAction?: () => void
  className?: string
}

export function ActiveCookCard({
  stepLabel,
  recipeTitle,
  remainingSeconds,
  totalSeconds,
  ingredients,
  actionLabel = "Next step",
  onAction,
  className,
}: ActiveCookCardProps) {
  const state = getTimerState(remainingSeconds)
  const styles = TIMER_STYLES[state]
  const safeTotal = Math.max(1, totalSeconds)
  const elapsed = Math.min(safeTotal, Math.max(0, safeTotal - remainingSeconds))
  const pct = state === "overtime" ? 100 : Math.round((elapsed / safeTotal) * 100)

  return (
    <article
      className={`flex w-full flex-col overflow-hidden rounded-3xl border border-border bg-input-background ${className ?? ""}`}
    >
      <div className={`flex items-center justify-between gap-2 px-4 py-3 ${styles.headerBg}`}>
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-extrabold text-foreground">{stepLabel}</span>
          <span className="truncate text-xs text-forest-700">{recipeTitle}</span>
        </div>
        <span className={`shrink-0 text-sm font-bold tabular-nums ${styles.text}`}>
          {formatTimerClock(remainingSeconds)}
        </span>
      </div>
      <div className="h-1.5 w-full bg-muted">
        <div className={`h-full ${styles.bar}`} style={{ width: `${pct}%` }} />
      </div>
      <ul className="flex flex-col gap-2 p-4">
        {ingredients.map((item) => (
          <li
            key={`${item.amount}-${item.name}-${item.prepNote ?? ""}`}
            className="flex items-baseline gap-2.5 text-sm"
          >
            <span className="w-14 shrink-0 font-bold tabular-nums text-primary">{item.amount}</span>
            <div className="min-w-0 flex-1">
              <span className="font-semibold text-foreground">{item.name}</span>
              {item.prepNote ? (
                <div className="text-xs text-muted-foreground">{item.prepNote}</div>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
      {actionLabel ? (
        <div className="px-4 pt-1 pb-4">
          <Button variant="primary" size="sm" onClick={onAction} className="h-11 w-full">
            {actionLabel}
          </Button>
        </div>
      ) : null}
    </article>
  )
}
