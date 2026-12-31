import { useRef } from "react"
import { Slider, useSlot } from "./motion"

export type TabOption = {
  value: string
  label: string
}

export type TabsProps = {
  options: ReadonlyArray<TabOption>
  value: string
  onValueChange: (value: string) => void
  variant?: "underline" | "mobile-dark" | "mobile-light"
  className?: string
}

export function Tabs({
  options,
  value,
  onValueChange,
  variant = "underline",
  className,
}: TabsProps) {
  const listRef = useRef<HTMLDivElement>(null)
  const slot = useSlot(listRef, value)

  if (variant === "mobile-dark") {
    return (
      <div
        role="tablist"
        className={`flex w-full max-w-md items-center justify-between gap-1 overflow-x-auto rounded-full bg-foreground p-1.5 ${className ?? ""}`}
      >
        {options.map((option) => {
          const active = option.value === value
          return (
            <button
              key={option.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onValueChange(option.value)}
              className={`h-12 min-w-0 flex-1 rounded-full px-3.5 text-sm whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-accent ${
                active
                  ? "bg-accent px-5 font-bold text-accent-foreground"
                  : "font-medium text-soft hover:text-cream-50"
              }`}
            >
              {active ? `✱ ${option.label}` : option.label}
            </button>
          )
        })}
      </div>
    )
  }

  if (variant === "mobile-light") {
    return (
      <div
        role="tablist"
        className={`flex w-full max-w-md items-center justify-around gap-1 rounded-3xl border border-border bg-surface p-2 ${className ?? ""}`}
      >
        {options.map((option) => {
          const active = option.value === value
          return (
            <button
              key={option.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onValueChange(option.value)}
              className={`flex h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-2xl px-2 text-xs transition-colors outline-none focus-visible:ring-3 focus-visible:ring-accent ${
                active
                  ? "bg-soft font-bold text-primary"
                  : "font-medium text-primary hover:bg-background"
              }`}
            >
              <span
                aria-hidden="true"
                className={`size-1.5 rounded-full ${active ? "bg-primary" : "bg-transparent"}`}
              />
              <span className="truncate">{option.label}</span>
            </button>
          )
        })}
      </div>
    )
  }

  return (
    <div
      role="tablist"
      ref={listRef}
      className={`relative flex w-full gap-6 overflow-x-auto border-b-[1.5px] border-border sm:gap-7 ${className ?? ""}`}
    >
      <Slider
        slot={slot ? { ...slot, y: slot.y + slot.height - 3, height: 3 } : null}
        className="bg-primary"
      />
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={active}
            data-on={active}
            onClick={() => onValueChange(option.value)}
            className={`relative -mb-[1.5px] h-11 shrink-0 text-base font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-accent ${
              active ? "text-primary" : "text-muted-foreground hover:text-primary"
            }`}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
