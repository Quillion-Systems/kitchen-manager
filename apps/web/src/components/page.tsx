import { Link } from "@tanstack/react-router"
import type { ReactNode } from "react"

// The body of a signed-in page, inside the app shell (routes/_app.tsx), which
// already handles the nav, the session and the local database. A page gets a
// title and, when it sits under another page, a link back to it.
export function Page({
  title,
  back,
  width = "max-w-3xl",
  children,
}: {
  // Left out when the body has its own heading (a recipe's title).
  title?: string
  // A parent page, e.g. a recipe links back to Recipes.
  back?: { to: string; label: string }
  // Tailwind max-width class for the page's column.
  width?: string
  children: ReactNode
}) {
  return (
    <div className={`mx-auto ${width} px-6 py-10`}>
      {back ? (
        <Link
          to={back.to}
          className="mb-4 inline-block text-xs uppercase tracking-widest text-neutral-500 hover:text-neutral-300"
        >
          ← {back.label}
        </Link>
      ) : null}
      {title ? <h1 className="mb-6 text-2xl font-semibold">{title}</h1> : <div className="mb-2" />}
      {children}
    </div>
  )
}
