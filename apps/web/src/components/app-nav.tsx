import logoUrl from "@kitchen-manager/brand/logo_dark.svg?url"
import logoLightUrl from "@kitchen-manager/brand/logo_light.svg?url"
import {
  ChevronDown,
  ChevronUp,
  LogOut,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  X,
} from "lucide-react"
import { type ReactNode, useEffect, useRef, useState } from "react"
import { Avatar } from "./avatar"
import { IconButton } from "./icon-button"

export type AppNavItem = {
  key: string
  label: string
  href?: string
  section?: string
  count?: number
  icon?: ReactNode
}

export type AppNavAccountAction = {
  key: string
  label: string
  href?: string
  tone?: "default" | "warning" | "destructive"
  onSelect?: () => void
}

export type AppNavUser = {
  email: string
  name?: string
  initials?: string
  avatarSrc?: string
  subtitle?: string
}

export type AppNavProps = {
  items: ReadonlyArray<AppNavItem>
  activeKey: string
  onNavigate?: (item: AppNavItem) => void
  user?: AppNavUser
  onSignOut?: () => void
  onSettingsSelect?: () => void
  // Optional extra items inside the account menu (e.g. Admin).
  accountActions?: ReadonlyArray<AppNavAccountAction>
  // Forces a specific breakpoint layout for Storybook previews while defaulting
  // to true CSS responsive breakpoints in production.
  layout?: "responsive" | "desktop" | "tablet" | "mobile"
  defaultAccountOpen?: boolean
  defaultMobileDrawerOpen?: boolean
  defaultTabletCollapsed?: boolean
  children?: ReactNode
  className?: string
}

export const DEFAULT_MAIN_NAV_ITEMS: ReadonlyArray<AppNavItem> = [
  { key: "products", label: "Products" },
  { key: "inventory", label: "Inventory" },
]

export function AppNav({
  items = DEFAULT_MAIN_NAV_ITEMS,
  activeKey,
  onNavigate,
  user,
  onSignOut,
  onSettingsSelect,
  accountActions = [],
  layout = "responsive",
  defaultAccountOpen = false,
  defaultMobileDrawerOpen = false,
  defaultTabletCollapsed = false,
  children,
  className,
}: AppNavProps) {
  const [accountOpen, setAccountOpen] = useState(defaultAccountOpen)
  const [mobileMoreOpen, setMobileMoreOpen] = useState(defaultMobileDrawerOpen)
  const [tabletCollapsed, setTabletCollapsed] = useState(defaultTabletCollapsed)
  const desktopAccountRef = useRef<HTMLDivElement>(null)
  const mobileAccountRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!accountOpen && !mobileMoreOpen) return
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setAccountOpen(false)
        setMobileMoreOpen(false)
      }
    }
    function handlePointerDown(event: MouseEvent) {
      const target = event.target as Node
      const inDesktop = desktopAccountRef.current?.contains(target)
      const inMobile = mobileAccountRef.current?.contains(target)
      if (!inDesktop && !inMobile) {
        setAccountOpen(false)
      }
    }
    window.addEventListener("keydown", handleKey)
    window.addEventListener("mousedown", handlePointerDown)
    return () => {
      window.removeEventListener("keydown", handleKey)
      window.removeEventListener("mousedown", handlePointerDown)
    }
  }, [accountOpen, mobileMoreOpen])

  const sections = groupItemsBySection(items)

  // Bottom tab bar shows up to 4 destinations directly. When > 4 items exist,
  // show 3 primary tabs + a "More" sheet trigger for the remaining items.
  const hasOverflowTabs = items.length > 4
  const primaryMobileTabs = hasOverflowTabs ? items.slice(0, 3) : items
  const overflowMobileTabs = hasOverflowTabs ? items.slice(3) : []
  const activeInOverflow = overflowMobileTabs.some((tab) => tab.key === activeKey)

  const showMobileOnly = layout === "mobile"
  const showDesktopOrTablet = layout === "desktop" || layout === "tablet"
  const isSidebarCompact = layout === "tablet" ? tabletCollapsed : false

  const sidebarVisibility = showMobileOnly
    ? "hidden"
    : showDesktopOrTablet
      ? "flex"
      : "hidden md:flex"

  const mobileBarVisibility = showDesktopOrTablet
    ? "hidden"
    : showMobileOnly
      ? "flex"
      : "flex md:hidden"

  const outerDirection = showMobileOnly
    ? "flex-col"
    : showDesktopOrTablet
      ? "flex-row"
      : "flex-col md:flex-row"

  function handleItemClick(item: AppNavItem) {
    onNavigate?.(item)
    setMobileMoreOpen(false)
  }

  function triggerSettings() {
    if (onSettingsSelect) {
      onSettingsSelect()
    } else {
      onNavigate?.({ key: "settings", label: "Settings" })
    }
    setAccountOpen(false)
  }

  return (
    <div
      className={`relative flex min-h-screen w-full bg-background ${outerDirection} ${className ?? ""}`}
    >
      {/* ─── Desktop & Tablet Sidebar ──────────────────────────────────── */}
      <aside
        aria-label="Main navigation"
        className={`${sidebarVisibility} ${
          isSidebarCompact ? "w-20" : "w-60 lg:w-64"
        } shrink-0 flex-col bg-foreground px-3 pt-6 pb-4 text-cream-50 transition-[width] duration-200`}
      >
        <div
          className={`flex items-center pb-6 ${
            isSidebarCompact ? "justify-center px-1" : "justify-between gap-2 px-3"
          }`}
        >
          {isSidebarCompact ? (
            <span className="text-2xl font-extrabold leading-none tracking-[-0.055em] text-accent">
              ✱
            </span>
          ) : (
            <img
              src={logoUrl}
              alt="Just in Thyme"
              height={28}
              className="h-7 w-auto max-w-[140px] object-contain"
            />
          )}
          {layout === "tablet" ? (
            <button
              type="button"
              onClick={() => setTabletCollapsed((prev) => !prev)}
              aria-label={isSidebarCompact ? "Expand navigation" : "Collapse navigation"}
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-forest-300 transition-colors hover:bg-primary hover:text-cream-50 focus-visible:ring-3 focus-visible:ring-accent focus-visible:outline-none"
            >
              {isSidebarCompact ? (
                <PanelLeftOpen className="size-4" />
              ) : (
                <PanelLeftClose className="size-4" />
              )}
            </button>
          ) : null}
        </div>

        <nav className="flex flex-1 flex-col gap-4">
          {sections.map(([sectionName, sectionItems]) => (
            <div key={sectionName || "__root"} className="flex flex-col gap-1">
              {sectionName && !isSidebarCompact ? (
                <div className="px-3.5 pb-1 text-2xs font-semibold uppercase tracking-[0.08em] text-forest-400">
                  {sectionName}
                </div>
              ) : null}
              {sectionItems.map((item) => {
                const active = item.key === activeKey
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleItemClick(item)}
                    aria-current={active ? "page" : undefined}
                    title={isSidebarCompact ? item.label : undefined}
                    className={`flex h-11 items-center justify-between gap-2 rounded-[14px] px-3.5 text-left text-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-accent ${
                      active
                        ? "bg-accent font-bold text-accent-foreground"
                        : "font-medium text-cream-50 hover:bg-primary"
                    }`}
                  >
                    <span
                      className={`flex min-w-0 items-center gap-2.5 truncate ${
                        isSidebarCompact ? "mx-auto" : ""
                      }`}
                    >
                      {item.icon ? <span className="shrink-0">{item.icon}</span> : null}
                      {isSidebarCompact ? (
                        <span className="text-xs font-bold">
                          {item.label.slice(0, 2).toUpperCase()}
                        </span>
                      ) : (
                        <span className="truncate">{item.label}</span>
                      )}
                    </span>
                    {!isSidebarCompact && typeof item.count === "number" && item.count > 0 ? (
                      <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-bold tabular-nums text-accent">
                        {item.count}
                      </span>
                    ) : null}
                  </button>
                )
              })}
            </div>
          ))}
        </nav>

        {/* Signed-in account trigger + UPWARD popover menu */}
        {user ? (
          <div ref={desktopAccountRef} className="relative mt-auto border-t border-primary pt-3">
            {accountOpen ? (
              <div
                role="menu"
                aria-label="Account actions"
                style={{ bottom: "100%" }}
                className={`absolute bottom-full left-0 z-30 mb-2.5 flex flex-col gap-1 rounded-2xl border border-forest-700 bg-primary p-2 shadow-xl ${
                  isSidebarCompact ? "w-56" : "right-0"
                }`}
              >
                <div className="border-b border-forest-700/70 px-3 py-2">
                  <div className="text-2xs uppercase tracking-[0.06em] text-forest-300">
                    Signed in as
                  </div>
                  <div className="truncate text-xs font-semibold text-cream-50">{user.email}</div>
                </div>
                <button
                  type="button"
                  role="menuitem"
                  aria-current={activeKey === "settings" ? "page" : undefined}
                  onClick={triggerSettings}
                  className={`flex h-10 items-center gap-2.5 rounded-xl px-3 text-left text-sm transition-colors focus-visible:outline-none ${
                    activeKey === "settings"
                      ? "bg-accent font-bold text-accent-foreground"
                      : "font-medium text-cream-50 hover:bg-foreground focus-visible:bg-foreground"
                  }`}
                >
                  <Settings
                    className={`size-4 shrink-0 ${
                      activeKey === "settings" ? "text-accent-foreground" : "text-forest-300"
                    }`}
                  />
                  <span className="truncate">Settings</span>
                </button>
                {accountActions.map((action) => (
                  <button
                    key={action.key}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      action.onSelect?.()
                      setAccountOpen(false)
                    }}
                    className={`flex h-10 items-center gap-2.5 rounded-xl px-3 text-left text-sm font-medium transition-colors hover:bg-foreground focus-visible:bg-foreground focus-visible:outline-none ${
                      action.tone === "warning"
                        ? "text-amber-300"
                        : action.tone === "destructive"
                          ? "text-rust-400"
                          : "text-cream-50"
                    }`}
                  >
                    <span className="truncate">{action.label}</span>
                  </button>
                ))}
                <div className="my-0.5 h-px bg-forest-700/70" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setAccountOpen(false)
                    onSignOut?.()
                  }}
                  className="flex h-10 items-center gap-2.5 rounded-xl px-3 text-left text-sm font-semibold text-rust-400 transition-colors hover:bg-foreground focus-visible:bg-foreground focus-visible:outline-none"
                >
                  <LogOut className="size-4 shrink-0" />
                  <span>Sign out</span>
                </button>
              </div>
            ) : null}

            <button
              type="button"
              onClick={() => setAccountOpen((prev) => !prev)}
              aria-expanded={accountOpen}
              aria-haspopup="menu"
              className={`flex w-full items-center gap-2.5 rounded-2xl p-2 text-left transition-colors hover:bg-primary focus-visible:ring-3 focus-visible:ring-accent focus-visible:outline-none ${
                isSidebarCompact ? "justify-center" : ""
              }`}
            >
              <Avatar
                name={user.name ?? user.email}
                initials={user.initials}
                src={user.avatarSrc}
                tone="soft"
                size="md"
              />
              {!isSidebarCompact ? (
                <>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-bold text-cream-50">
                      {user.name ?? user.email}
                    </div>
                    <div className="truncate text-xs text-forest-400">
                      {user.subtitle ?? (user.name ? user.email : "Signed in")}
                    </div>
                  </div>
                  <ChevronUp
                    className={`size-4 shrink-0 text-forest-400 transition-transform duration-200 ${
                      accountOpen ? "rotate-180" : ""
                    }`}
                  />
                </>
              ) : null}
            </button>
          </div>
        ) : null}
      </aside>

      {/* ─── Mobile Top Bar ────────────────────────────────────────────── */}
      <header
        className={`${mobileBarVisibility} sticky top-0 z-20 h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-background px-4`}
      >
        <img
          src={logoLightUrl}
          alt="Just in Thyme"
          height={24}
          className="h-6 w-auto max-w-[120px] shrink-0 object-contain"
        />

        {user ? (
          <div ref={mobileAccountRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setAccountOpen((prev) => !prev)
                setMobileMoreOpen(false)
              }}
              aria-label="Account menu"
              aria-expanded={accountOpen}
              aria-haspopup="menu"
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface py-1 pr-2.5 pl-1 transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-accent focus-visible:outline-none"
            >
              <Avatar
                name={user.name ?? user.email}
                initials={user.initials}
                src={user.avatarSrc}
                tone="soft"
                size="sm"
              />
              <ChevronDown
                className={`size-3.5 text-primary transition-transform ${
                  accountOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {accountOpen ? (
              <div
                role="menu"
                aria-label="Account menu"
                className="absolute top-full right-0 z-30 mt-2 flex w-60 flex-col gap-1 rounded-2xl border border-border bg-surface p-2 shadow-xl"
              >
                <div className="border-b border-border px-3 py-2">
                  <div className="text-2xs uppercase tracking-[0.06em] text-forest-700">
                    Signed in as
                  </div>
                  <div className="truncate text-xs font-bold text-foreground">{user.email}</div>
                </div>
                <button
                  type="button"
                  role="menuitem"
                  aria-current={activeKey === "settings" ? "page" : undefined}
                  onClick={triggerSettings}
                  className={`flex h-10 items-center gap-2.5 rounded-xl px-3 text-left text-sm transition-colors ${
                    activeKey === "settings"
                      ? "bg-soft font-bold text-primary"
                      : "font-semibold text-foreground hover:bg-background"
                  }`}
                >
                  <Settings className="size-4 text-primary" />
                  Settings
                </button>
                {accountActions.map((action) => (
                  <button
                    key={action.key}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      action.onSelect?.()
                      setAccountOpen(false)
                    }}
                    className="flex h-10 items-center gap-2.5 rounded-xl px-3 text-left text-sm font-semibold text-foreground transition-colors hover:bg-background"
                  >
                    {action.label}
                  </button>
                ))}
                <div className="my-0.5 h-px bg-border" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setAccountOpen(false)
                    onSignOut?.()
                  }}
                  className="flex h-10 items-center gap-2.5 rounded-xl px-3 text-left text-sm font-semibold text-destructive transition-colors hover:bg-rust-300/40"
                >
                  <LogOut className="size-4" />
                  Sign out
                </button>
              </div>
            ) : null}
          </div>
        ) : null}
      </header>

      {/* ─── Page Content Slot ─────────────────────────────────────────── */}
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 md:px-10 md:py-8">{children}</main>

      {/* ─── Mobile Bottom Navigation + Optional "More" Sheet ──────────── */}
      <div
        className={`${mobileBarVisibility} sticky bottom-0 z-20 mt-auto flex-col gap-2 px-3 pt-2 pb-3`}
      >
        {mobileMoreOpen && overflowMobileTabs.length > 0 ? (
          <div
            role="dialog"
            aria-label="More navigation links"
            className="mx-auto flex w-full max-w-md flex-col gap-1 rounded-3xl border border-border bg-surface p-3 shadow-xl"
          >
            <div className="flex items-center justify-between px-2 pb-1">
              <span className="text-xs font-bold uppercase tracking-[0.06em] text-forest-700">
                More pages
              </span>
              <IconButton
                variant="ghost"
                size="sm"
                aria-label="Close more pages"
                onClick={() => setMobileMoreOpen(false)}
              >
                <X />
              </IconButton>
            </div>
            {overflowMobileTabs.map((item) => {
              const active = item.key === activeKey
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleItemClick(item)}
                  aria-current={active ? "page" : undefined}
                  className={`flex h-12 items-center justify-between rounded-2xl px-4 text-left text-sm transition-colors ${
                    active
                      ? "bg-primary font-bold text-accent"
                      : "font-semibold text-foreground hover:bg-background"
                  }`}
                >
                  <span>{item.label}</span>
                  {typeof item.count === "number" && item.count > 0 ? (
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-bold tabular-nums ${
                        active ? "bg-accent text-accent-foreground" : "bg-soft text-primary"
                      }`}
                    >
                      {item.count}
                    </span>
                  ) : null}
                </button>
              )
            })}
          </div>
        ) : null}

        <nav
          aria-label="Primary mobile navigation"
          className="mx-auto flex h-[60px] w-full max-w-md items-center justify-between gap-1 rounded-full bg-foreground p-1.5 shadow-lg"
        >
          {primaryMobileTabs.map((tab) => {
            const active = tab.key === activeKey
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => handleItemClick(tab)}
                aria-current={active ? "page" : undefined}
                className={`flex h-12 min-w-0 flex-1 items-center justify-center rounded-full px-3 text-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-accent ${
                  active
                    ? "bg-accent font-bold text-accent-foreground"
                    : "font-medium text-soft hover:text-cream-50"
                }`}
              >
                <span className="truncate">{active ? `✱ ${tab.label}` : tab.label}</span>
              </button>
            )
          })}
          {hasOverflowTabs ? (
            <button
              type="button"
              onClick={() => {
                setMobileMoreOpen((prev) => !prev)
                setAccountOpen(false)
              }}
              aria-expanded={mobileMoreOpen}
              className={`flex h-12 shrink-0 items-center justify-center gap-1 rounded-full px-4 text-sm font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-accent ${
                activeInOverflow || mobileMoreOpen
                  ? "bg-accent font-bold text-accent-foreground"
                  : "text-soft hover:text-cream-50"
              }`}
            >
              <MoreHorizontal className="size-4" />
              <span>More</span>
            </button>
          ) : null}
        </nav>
      </div>
    </div>
  )
}

function groupItemsBySection(
  items: ReadonlyArray<AppNavItem>,
): Array<[string, ReadonlyArray<AppNavItem>]> {
  const map = new Map<string, AppNavItem[]>()
  for (const item of items) {
    const key = item.section ?? ""
    const bucket = map.get(key)
    if (bucket) bucket.push(item)
    else map.set(key, [item])
  }
  return Array.from(map.entries())
}
