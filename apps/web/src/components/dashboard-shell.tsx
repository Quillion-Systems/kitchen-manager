import logoUrl from "@kitchen-manager/brand/logo_dark.svg?url"
import logoLightUrl from "@kitchen-manager/brand/logo_light.svg?url"
import type { ReactNode } from "react"

// The outer frame every signed-in dashboard page sits inside. One component,
// two layouts: at `md` and up it renders the desktop sidebar + header; below
// `md` it renders the mobile top bar + content greeting + bottom tab bar
// (matching the two Figma frames — Desktop / Home and Mobile / Home).
//
// Both layouts share one `children` slot, so the screen body renders once and
// stays in a single React subtree — no duplicate state, no useMediaQuery.
// Pieces that only make sense in one layout (primary action in the desktop
// header, search bar) are documented as such.

export type DashboardNavKey =
  | "home"
  | "pantry"
  | "recipes"
  | "meal-plan"
  | "shopping-list"
  | "collections"
  | "insights"

export type DashboardShellProps = {
  activeNav?: DashboardNavKey
  // Counts shown as trailing badges on desktop sidebar rows. Missing / zero
  // hides the badge. Mobile tab bar does not surface counts.
  navCounts?: Partial<Record<DashboardNavKey, number>>
  user: {
    initials: string
    name: string
    subtitle?: string
  }
  // Pre-formatted eyebrow. Caller owns formatting (timezone, i18n, mobile
  // shortens to "WED · 7 OCT" — they're separate strings on purpose).
  dateLabel?: string
  dateLabelMobile?: string
  // "Good evening" style lead. The italic name tail is a separate prop so the
  // font-swap renders cleanly without the shell parsing a greeting string.
  greeting?: string
  greetingName?: string
  // Desktop-only header affordances.
  searchPlaceholder?: string
  searchValue?: string
  onSearchChange?: (value: string) => void
  // Right-side action in the desktop header (e.g. "+ Add groceries"). Not
  // rendered on mobile — the mobile designs surface primary actions inside
  // the screen body instead of the top bar.
  primaryAction?: ReactNode
  // Bell / notifications icon-button slot used in both layouts (desktop
  // header right side, mobile top bar right side). Defaults to a built-in
  // bell button that doesn't do anything until wired.
  notificationsSlot?: ReactNode
  children?: ReactNode
}

const KITCHEN_NAV: ReadonlyArray<{ key: DashboardNavKey; label: string }> = [
  { key: "home", label: "Home" },
  { key: "pantry", label: "Pantry" },
  { key: "recipes", label: "Recipes" },
  { key: "meal-plan", label: "Meal plan" },
  { key: "shopping-list", label: "Shopping list" },
]

const YOU_NAV: ReadonlyArray<{ key: DashboardNavKey; label: string }> = [
  { key: "collections", label: "Collections" },
  { key: "insights", label: "Insights" },
]

// Mobile tab bar is a curated subset — 4 slots only. "Meal plan" collapses
// to "Plan". Collections / Insights / Shopping list live elsewhere on mobile.
const MOBILE_TABS: ReadonlyArray<{
  key: DashboardNavKey
  label: string
  activeLabel?: string
}> = [
  { key: "home", label: "Home", activeLabel: "✱ Home" },
  { key: "pantry", label: "Pantry" },
  { key: "recipes", label: "Recipes" },
  { key: "meal-plan", label: "Plan" },
]

export function DashboardShell({
  activeNav = "home",
  navCounts,
  user,
  dateLabel,
  dateLabelMobile,
  greeting = "Good evening",
  greetingName,
  searchPlaceholder = "Search pantry or recipes",
  searchValue,
  onSearchChange,
  primaryAction,
  notificationsSlot,
  children,
}: DashboardShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-background md:flex-row">
      <DesktopSidebar activeNav={activeNav} navCounts={navCounts} user={user} />
      <MobileTopBar user={user} notificationsSlot={notificationsSlot} />
      <div className="flex min-w-0 flex-1 flex-col pb-[84px] md:pb-0">
        <DesktopHeader
          dateLabel={dateLabel}
          greeting={greeting}
          greetingName={greetingName}
          searchPlaceholder={searchPlaceholder}
          searchValue={searchValue}
          onSearchChange={onSearchChange}
          primaryAction={primaryAction}
          notificationsSlot={notificationsSlot}
        />
        <main className="flex-1 px-4 pb-8 md:px-10 md:pb-10">
          <MobileGreeting
            dateLabel={dateLabelMobile ?? dateLabel}
            greeting={greeting}
            greetingName={greetingName}
          />
          {children}
        </main>
      </div>
      <MobileTabBar activeNav={activeNav} />
    </div>
  )
}

// ─── Desktop sidebar ─────────────────────────────────────────────────────

function DesktopSidebar({
  activeNav,
  navCounts,
  user,
}: Required<Pick<DashboardShellProps, "activeNav" | "user">> &
  Pick<DashboardShellProps, "navCounts">) {
  return (
    <aside className="hidden w-[264px] shrink-0 flex-col gap-1 bg-foreground px-3 pt-7 pb-5 md:flex">
      <div className="px-3.5 pb-5">
        <img src={logoUrl} alt="thyme" className="h-7 w-auto" />
      </div>
      <SidebarSection label="Kitchen">
        {KITCHEN_NAV.map((item) => (
          <SidebarNavItem
            key={item.key}
            label={item.label}
            count={navCounts?.[item.key]}
            active={activeNav === item.key}
          />
        ))}
      </SidebarSection>
      <SidebarSection label="You">
        {YOU_NAV.map((item) => (
          <SidebarNavItem
            key={item.key}
            label={item.label}
            count={navCounts?.[item.key]}
            active={activeNav === item.key}
          />
        ))}
      </SidebarSection>
      <div className="flex-1" />
      <UserStrip user={user} />
    </aside>
  )
}

function SidebarSection({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col">
      <div className="px-3.5 pt-3.5 pb-1.5 text-2xs font-semibold uppercase tracking-[0.1em] text-forest-400">
        {label}
      </div>
      <div className="flex flex-col gap-1">{children}</div>
    </div>
  )
}

function SidebarNavItem({
  label,
  count,
  active,
}: {
  label: string
  count?: number
  active: boolean
}) {
  const base =
    "flex h-11 items-center justify-between rounded-[14px] pr-3 pl-3.5 text-[15px] transition-colors"
  const tone = active
    ? "bg-accent font-bold text-accent-foreground"
    : "font-medium text-cream-50 hover:bg-forest-800"
  return (
    <button type="button" aria-current={active ? "page" : undefined} className={`${base} ${tone}`}>
      <span>{label}</span>
      {typeof count === "number" && count > 0 ? (
        <span
          className={`text-xs font-semibold ${
            active ? "text-accent-foreground/70" : "text-forest-400"
          }`}
        >
          {count}
        </span>
      ) : null}
    </button>
  )
}

function UserStrip({ user }: Pick<DashboardShellProps, "user">) {
  return (
    <div className="flex items-center gap-2.5 px-2 pt-4 pb-1">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-bold text-accent-foreground">
        {user.initials}
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-semibold text-cream-50">{user.name}</div>
        {user.subtitle ? (
          <div className="truncate text-xs text-forest-400">{user.subtitle}</div>
        ) : null}
      </div>
    </div>
  )
}

// ─── Desktop header ──────────────────────────────────────────────────────

function DesktopHeader({
  dateLabel,
  greeting,
  greetingName,
  searchPlaceholder,
  searchValue,
  onSearchChange,
  primaryAction,
  notificationsSlot,
}: Pick<
  DashboardShellProps,
  | "dateLabel"
  | "greeting"
  | "greetingName"
  | "searchPlaceholder"
  | "searchValue"
  | "onSearchChange"
  | "primaryAction"
  | "notificationsSlot"
>) {
  return (
    <header className="hidden items-center justify-between gap-6 px-10 pt-9 pb-5 md:flex">
      <div className="flex min-w-0 flex-col gap-1">
        {dateLabel ? (
          <div className="text-xs font-normal uppercase tracking-[0.06em] text-forest-700">
            {dateLabel}
          </div>
        ) : null}
        <h1 className="text-4xl font-extrabold leading-[1.1] tracking-[-0.03em] text-foreground">
          {greeting}
          {greetingName ? (
            <>
              <span className="font-sans">, </span>
              <span className="font-serif font-normal italic">{greetingName}</span>
            </>
          ) : null}
        </h1>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <SearchInput
          placeholder={searchPlaceholder ?? ""}
          value={searchValue}
          onChange={onSearchChange}
        />
        {notificationsSlot ?? <BellButton />}
        {primaryAction}
      </div>
    </header>
  )
}

function SearchInput({
  placeholder,
  value,
  onChange,
}: {
  placeholder: string
  value?: string
  onChange?: (value: string) => void
}) {
  return (
    <label className="flex h-12 w-[320px] items-center gap-2.5 rounded-full border border-border bg-input-background px-4 text-sm text-muted-foreground focus-within:ring-3 focus-within:ring-accent">
      <SearchIcon />
      <input
        type="search"
        placeholder={placeholder}
        value={value ?? ""}
        onChange={(e) => onChange?.(e.target.value)}
        className="min-w-0 flex-1 bg-transparent text-foreground outline-none placeholder:text-muted-foreground"
      />
    </label>
  )
}

function BellButton() {
  return (
    <button
      type="button"
      aria-label="Notifications"
      className="flex size-10 items-center justify-center rounded-full border border-border bg-surface text-muted-foreground hover:bg-cream-100 focus-visible:ring-3 focus-visible:ring-accent focus-visible:outline-none"
    >
      <BellIcon />
    </button>
  )
}

// ─── Mobile top bar ──────────────────────────────────────────────────────

function MobileTopBar({
  user,
  notificationsSlot,
}: Pick<DashboardShellProps, "user" | "notificationsSlot">) {
  return (
    <div className="sticky top-0 z-10 flex h-14 items-center justify-between bg-background px-5 py-2 md:hidden">
      <img src={logoLightUrl} alt="thyme" className="h-7 w-auto" />
      <div className="flex items-center gap-2">
        {notificationsSlot ?? <BellButton />}
        <div
          role="img"
          aria-label={user.name}
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-soft text-sm font-bold text-soft-foreground"
        >
          {user.initials}
        </div>
      </div>
    </div>
  )
}

function MobileGreeting({
  dateLabel,
  greeting,
  greetingName,
}: Pick<DashboardShellProps, "dateLabel" | "greeting" | "greetingName">) {
  if (!dateLabel && !greeting) return null
  return (
    <div className="flex flex-col gap-1 pt-2 pb-6 md:hidden">
      {dateLabel ? (
        <div className="text-xs font-normal uppercase tracking-[0.06em] text-forest-700">
          {dateLabel}
        </div>
      ) : null}
      {greeting ? (
        <h1 className="text-[32px] font-extrabold leading-[1.1] tracking-[-0.055em] text-foreground">
          {greeting}
          {greetingName ? (
            <>
              <span className="font-sans">, </span>
              <span className="font-serif font-normal italic">{greetingName}</span>
            </>
          ) : null}
        </h1>
      ) : null}
    </div>
  )
}

// ─── Mobile tab bar ──────────────────────────────────────────────────────

function MobileTabBar({ activeNav }: Required<Pick<DashboardShellProps, "activeNav">>) {
  return (
    <div className="fixed inset-x-4 bottom-2 z-10 flex h-[60px] items-center gap-0 rounded-[30px] bg-foreground p-1.5 md:hidden">
      {MOBILE_TABS.map((tab) => {
        const active = activeNav === tab.key
        return (
          <button
            key={tab.key}
            type="button"
            aria-current={active ? "page" : undefined}
            className={`flex h-12 items-center justify-center rounded-3xl px-[18px] text-sm transition-colors ${
              active
                ? "bg-accent font-bold text-accent-foreground"
                : "flex-1 font-medium text-forest-200"
            }`}
          >
            {active ? (tab.activeLabel ?? tab.label) : tab.label}
          </button>
        )
      })}
    </div>
  )
}

// ─── Icons ───────────────────────────────────────────────────────────────

function SearchIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 18 18"
      width="18"
      height="18"
      fill="none"
      className="shrink-0"
    >
      <circle cx="8" cy="8" r="5.25" stroke="currentColor" strokeWidth="2" />
      <path d="m13 13 2.5 2.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

function BellIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 18 18" width="18" height="18" fill="none">
      <path
        d="M4.5 13.5V8a4.5 4.5 0 1 1 9 0v5.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M3 13.5h12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path
        d="M7.5 15.5a1.5 1.5 0 0 0 3 0"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}
