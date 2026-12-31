import { Search, X } from "lucide-react"
import { type FormEvent, type KeyboardEvent, useRef } from "react"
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

// Text in a list being searched, with what was typed in bold.
export function Match({ text, query }: { text: string; query: string }) {
  const at = query ? text.toLowerCase().indexOf(query.toLowerCase()) : -1
  if (at < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, at)}
      <b className="font-extrabold text-foreground">{text.slice(at, at + query.length)}</b>
      {text.slice(at + query.length)}
    </>
  )
}

// The list under a search box is its results: there's no second list on top of
// it. Put this on an element around both, and `data-results` on the list, and
// the arrow keys move from the box through the rows and back.
export function onResultKeys(event: KeyboardEvent<HTMLElement>) {
  if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return
  const from = event.target as HTMLElement
  // A page can hold one box per screen size; the one on show counts.
  const box = [...event.currentTarget.querySelectorAll<HTMLElement>("input[type=search]")].find(
    (el) => el.offsetParent,
  )
  const rows = [...event.currentTarget.querySelectorAll("[data-results] li")]
    .map((row) => row.querySelector<HTMLElement>("button:not([tabindex='-1'])"))
    .filter((row) => row !== null)
  const at = rows.indexOf(from)
  if (from !== box && at < 0) return
  const to = event.key === "ArrowDown" ? rows[at + 1] : at > 0 ? rows[at - 1] : box
  event.preventDefault()
  to?.focus()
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
  const input = useRef<HTMLInputElement>(null)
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
        ref={input}
        name="q"
        type="search"
        value={value}
        defaultValue={defaultValue}
        onChange={(event) => onValueChange?.(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
      />
      {value && onValueChange ? (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => {
            onValueChange("")
            input.current?.focus()
          }}
          className="grid size-9 shrink-0 place-items-center rounded-full text-primary transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-accent"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      ) : null}
      {actionLabel ? (
        <Button type="submit" variant="primary" size="sm" className="h-10 shrink-0 px-4">
          {actionLabel}
        </Button>
      ) : null}
    </form>
  )
}
