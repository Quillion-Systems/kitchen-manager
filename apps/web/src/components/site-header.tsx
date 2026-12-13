import logoLightUrl from "@kitchen-manager/brand/logo_light.svg?url"
import { ChevronLeft, Menu, MoreHorizontal, X } from "lucide-react"
import { useState } from "react"
import { Avatar } from "./avatar"
import { Button } from "./button"
import { IconButton } from "./icon-button"

export type SiteHeaderLink = {
  key: string
  label: string
}

export type SiteHeaderProps = {
  links: ReadonlyArray<SiteHeaderLink>
  activeKey?: string
  onSelect?: (key: string) => void
  secondaryActionLabel?: string
  onSecondaryAction?: () => void
  primaryActionLabel?: string
  onPrimaryAction?: () => void
  className?: string
}

export function SiteHeader({
  links,
  activeKey,
  onSelect,
  secondaryActionLabel = "Sign in",
  onSecondaryAction,
  primaryActionLabel = "Get started",
  onPrimaryAction,
  className,
}: SiteHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <header className={`w-full ${className ?? ""}`}>
      <div className="flex items-center justify-between gap-3 rounded-full bg-background py-2 pr-2.5 pl-4 sm:pl-6">
        <img
          src={logoLightUrl}
          alt="thyme"
          height={24}
          className="h-6 w-auto max-w-[116px] shrink-0 object-contain"
        />

        <nav aria-label="Site navigation" className="hidden flex-1 items-center gap-1 md:flex">
          {links.map((link) => {
            const active = link.key === activeKey
            return (
              <button
                key={link.key}
                type="button"
                onClick={() => onSelect?.(link.key)}
                aria-current={active ? "page" : undefined}
                className={`h-10 rounded-full px-4 text-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-accent ${
                  active
                    ? "bg-soft font-bold text-primary"
                    : "font-medium text-primary hover:bg-muted"
                }`}
              >
                {link.label}
              </button>
            )
          })}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {secondaryActionLabel ? (
            <Button variant="ghost" size="sm" onClick={onSecondaryAction} className="h-11 px-4">
              {secondaryActionLabel}
            </Button>
          ) : null}
          {primaryActionLabel ? (
            <Button variant="primary" size="md" onClick={onPrimaryAction} className="px-5 text-sm">
              {primaryActionLabel}
            </Button>
          ) : null}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          {primaryActionLabel ? (
            <Button variant="primary" size="sm" onClick={onPrimaryAction}>
              {primaryActionLabel}
            </Button>
          ) : null}
          <IconButton
            variant="white"
            size="sm"
            aria-label={menuOpen ? "Close site menu" : "Open site menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? <X /> : <Menu />}
          </IconButton>
        </div>
      </div>

      {menuOpen ? (
        <div className="mt-2 flex flex-col gap-1 rounded-3xl border border-border bg-surface p-3 md:hidden">
          {links.map((link) => {
            const active = link.key === activeKey
            return (
              <button
                key={link.key}
                type="button"
                onClick={() => {
                  onSelect?.(link.key)
                  setMenuOpen(false)
                }}
                className={`flex h-11 items-center rounded-2xl px-4 text-left text-sm ${
                  active
                    ? "bg-soft font-bold text-primary"
                    : "font-medium text-primary hover:bg-muted"
                }`}
              >
                {link.label}
              </button>
            )
          })}
          {secondaryActionLabel ? (
            <button
              type="button"
              onClick={() => {
                onSecondaryAction?.()
                setMenuOpen(false)
              }}
              className="mt-1 flex h-11 items-center rounded-2xl border-t border-border px-4 pt-2 text-left text-sm font-semibold text-primary"
            >
              {secondaryActionLabel}
            </button>
          ) : null}
        </div>
      ) : null}
    </header>
  )
}

export type MobileTopBarProps = {
  variant?: "brand" | "detail"
  title?: string
  userInitials?: string
  onBack?: () => void
  onMore?: () => void
  className?: string
}

export function MobileTopBar({
  variant = "brand",
  title = "Thai green curry",
  userInitials = "MC",
  onBack,
  onMore,
  className,
}: MobileTopBarProps) {
  if (variant === "detail") {
    return (
      <div
        className={`grid w-full grid-cols-[44px_1fr_44px] items-center rounded-3xl bg-background p-2.5 ${className ?? ""}`}
      >
        <IconButton
          variant="white"
          size="sm"
          aria-label="Go back"
          onClick={onBack}
          className="size-11 border-0 bg-surface"
        >
          <ChevronLeft />
        </IconButton>
        <span className="truncate px-2 text-center text-base font-bold text-foreground">
          {title}
        </span>
        <IconButton
          variant="white"
          size="sm"
          aria-label="More options"
          onClick={onMore}
          className="size-11 border-0 bg-surface"
        >
          <MoreHorizontal />
        </IconButton>
      </div>
    )
  }

  return (
    <div
      className={`flex w-full items-center justify-between rounded-3xl bg-background py-3 pr-3 pl-4 ${className ?? ""}`}
    >
      <img
        src={logoLightUrl}
        alt="thyme"
        height={24}
        className="h-6 w-auto max-w-[116px] shrink-0 object-contain"
      />
      <Avatar initials={userInitials} tone="soft" size="md" />
    </div>
  )
}
