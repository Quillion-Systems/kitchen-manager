import type { ReactNode } from "react"
// Stands in for text or a picture that's still loading. Build a page's loading
// state from the same boxes, paddings and heights as the page itself, with these
// where the content goes, so nothing moves when it arrives. A soft pulse, which
// stops with reduced motion.
export function Skeleton({ className }: { className?: string }) {
  return (
    <span aria-hidden="true" className={`skeleton block rounded-md bg-border ${className ?? ""}`} />
  )
}

// Wraps a page's skeletons. They hold their space but stay unseen for the first
// 400ms, so a page that loads quickly goes straight to its content. Swap in the
// content as soon as it's ready; there's no minimum time on screen.
export function Loading({ className = "", children }: { className?: string; children: ReactNode }) {
  return (
    <div role="status" aria-label="Loading" data-skeleton className={`skeleton-late ${className}`}>
      {children}
    </div>
  )
}
