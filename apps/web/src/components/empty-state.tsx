import type { ReactNode } from "react"

// A dashed placeholder for a section with nothing in it ("No ingredients
// listed."). Keep the copy short; for a full-page empty state with a call to
// action, compose your own.
export type EmptyStateProps = {
  children: ReactNode
  className?: string
}

export function EmptyState({ children, className }: EmptyStateProps) {
  return (
    <div
      className={`rounded-2xl border border-dashed border-input px-6 py-8 text-center text-sm text-muted-foreground ${className ?? ""}`}
    >
      {children}
    </div>
  )
}
