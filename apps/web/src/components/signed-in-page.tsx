import { Link } from "@tanstack/react-router"
import { type ReactNode, useEffect, useState } from "react"
import { useSession } from "#/lib/auth-client"
import { PowerSyncProvider } from "#/lib/powersync/provider"

// The frame of a signed-in page: a back link, a title, and the body, which
// only mounts once there's a session. PowerSync (wa-sqlite) can't run during
// SSR, and there's nothing to sync until we can mint a token, so the provider
// (which owns the DB lifecycle) waits for both. Same pattern as Products.
export function SignedInPage({
  title,
  back = { to: "/", label: "Just in Thyme" },
  signedOutText,
  children,
}: {
  // Left out when the body has its own heading (a recipe's title).
  title?: string
  back?: { to: string; label: string }
  // "to see your household's recipes."
  signedOutText: string
  children: ReactNode
}) {
  const { data: session, isPending } = useSession()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  return (
    <main className="min-h-screen bg-neutral-950 text-neutral-100">
      <div className="mx-auto max-w-3xl px-6 py-16">
        <Link
          to={back.to}
          className="text-xs uppercase tracking-widest text-neutral-500 hover:text-neutral-300"
        >
          ← {back.label}
        </Link>
        {title ? (
          <h1 className="mt-4 mb-6 text-2xl font-semibold">{title}</h1>
        ) : (
          <div className="mb-6" />
        )}
        {isPending || !mounted ? null : session ? (
          <PowerSyncProvider>{children}</PowerSyncProvider>
        ) : (
          <p className="text-sm text-neutral-400">
            <Link to="/sign-in" className="text-sky-400 hover:underline">
              Sign in
            </Link>{" "}
            {signedOutText}
          </p>
        )}
      </div>
    </main>
  )
}
