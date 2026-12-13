import { Search } from "lucide-react"
import type { FormEvent } from "react"
import { Button } from "./button"

export type SearchBarProps = {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  onSubmit?: (value: string) => void
  placeholder?: string
  tone?: "light" | "dark"
  actionLabel?: string
  className?: string
}

export function SearchBar({
  value,
  defaultValue,
  onValueChange,
  onSubmit,
  placeholder = "Search pantry, recipes, or ingredients",
  tone = "light",
  actionLabel,
  className,
}: SearchBarProps) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!onSubmit) return
    const formData = new FormData(event.currentTarget)
    const query = String(formData.get("q") ?? "")
    onSubmit(value ?? query)
  }

  if (tone === "dark") {
    return (
      <form
        onSubmit={handleSubmit}
        className={`flex h-12 w-full items-center gap-2.5 rounded-full bg-foreground px-4 focus-within:ring-3 focus-within:ring-accent ${className ?? ""}`}
      >
        <Search className="size-4 shrink-0 text-accent" />
        <input
          name="q"
          type="search"
          value={value}
          defaultValue={defaultValue}
          onChange={(event) => onValueChange?.(event.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
          className="min-w-0 flex-1 bg-transparent text-sm text-cream-50 outline-none placeholder:text-forest-400"
        />
      </form>
    )
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={`flex h-14 w-full items-center gap-2.5 rounded-full border-[1.5px] border-input bg-input-background py-1 pr-2 pl-4 transition-colors hover:border-forest-400 focus-within:border-primary focus-within:ring-3 focus-within:ring-accent sm:pl-5 ${className ?? ""}`}
    >
      <Search className="size-4 shrink-0 text-primary sm:size-5" />
      <input
        name="q"
        type="search"
        value={value}
        defaultValue={defaultValue}
        onChange={(event) => onValueChange?.(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground"
      />
      {actionLabel ? (
        <Button type="submit" variant="primary" size="sm" className="h-10 shrink-0 px-4">
          {actionLabel}
        </Button>
      ) : null}
    </form>
  )
}
