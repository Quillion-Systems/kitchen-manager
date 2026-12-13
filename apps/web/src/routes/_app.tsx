import { createFileRoute, Navigate, Outlet } from "@tanstack/react-router"
import { useEffect, useState } from "react"
import { AppShell } from "#/components/app-shell"
import { useSession } from "#/lib/auth-client"
import { PowerSyncProvider } from "#/lib/powersync/provider"

// Layout for every signed-in page (no URL segment of its own): the app nav
// around the page, and one local database shared by all of them, so moving
// between pages doesn't restart sync. Signed-out visitors go to sign-in.
//
// PowerSync (wa-sqlite) can't run during SSR, and there's nothing to sync until
// we can mint a token, so the provider waits for both a mounted client and a
// session. useSession is client-only too, so render nothing until it settles.
export const Route = createFileRoute("/_app")({ component: AppLayout })

function AppLayout() {
  const { data: session, isPending } = useSession()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  if (isPending || !mounted) return <div className="min-h-screen bg-background" />
  if (!session) return <Navigate to="/sign-in" />

  return (
    <AppShell user={session.user}>
      <PowerSyncProvider>
        <Outlet />
      </PowerSyncProvider>
    </AppShell>
  )
}
