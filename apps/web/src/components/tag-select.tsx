import { ChevronDown, Plus } from "lucide-react"
import { useId, useRef, useState } from "react"
import { Button } from "./button"
import { Checkbox } from "./checkbox"
import { Input } from "./input"
import { CHOICE_FIELD, ChoicePanel } from "./pane"

// Picks a product's tags from a list of checkboxes, like the tag filter.
// Typing narrows the list, and a name that isn't there yet can be added.
export type TagSelectProps = {
  label: string
  // Heads the list when it opens.
  title?: string
  value: ReadonlyArray<string>
  onChange: (tags: string[]) => void
  options: ReadonlyArray<string>
  placeholder?: string
  className?: string
}

const MAX = 50

export function TagSelect({
  label,
  title = "Tags",
  value,
  onChange,
  options,
  placeholder = "Pick tags",
  className,
}: TagSelectProps) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const triggerRef = useRef<HTMLButtonElement>(null)
  // Picked ones lead. The order is set when it opens, so none move while picking.
  const [names, setNames] = useState<string[]>([])

  function toggleOpen() {
    setQuery("")
    setNames([...new Set([...value, ...options])])
    setOpen(!open)
  }
  const toggle = (tag: string) =>
    onChange(value.includes(tag) ? value.filter((t) => t !== tag) : [...value, tag])
  const typed = query.trim()
  const found = names.filter((name) => name.toLowerCase().includes(typed.toLowerCase()))
  const same = names.find((name) => name.toLowerCase() === typed.toLowerCase())
  function add() {
    if (!typed) return
    const tag = same ?? typed
    if (!same) setNames([tag, ...names])
    if (!value.includes(tag)) onChange([...value, tag])
    setQuery("")
  }

  return (
    <div className={`relative flex flex-col gap-2 ${className ?? ""}`}>
      <span id={`${id}-label`} className="text-sm font-medium text-foreground">
        {label}
      </span>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-labelledby={`${id}-label ${id}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={toggleOpen}
        className={CHOICE_FIELD}
      >
        <span className={`min-w-0 truncate ${value.length ? "" : "text-muted-foreground"}`}>
          {value.length ? value.join(", ") : placeholder}
        </span>
        <ChevronDown aria-hidden="true" className="size-4 shrink-0" strokeWidth={2} />
      </button>
      <ChoicePanel open={open} title={title} onClose={() => setOpen(false)} trigger={triggerRef}>
        <Input
          aria-label="Find or add a tag"
          placeholder="Find or add a tag"
          autoComplete="off"
          maxLength={MAX}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return
            e.preventDefault()
            add()
          }}
        />
        <ul
          data-scroll
          className="-mx-2 flex h-[min(20rem,42dvh)] touch-pan-y flex-col overflow-y-auto overscroll-contain px-0.5"
        >
          {typed && !same ? (
            <li>
              <button
                type="button"
                onClick={add}
                className="flex min-h-11 w-full items-center gap-3 rounded-[14px] px-2.5 text-left text-sm font-bold text-foreground outline-none transition-colors hover:bg-muted focus-visible:bg-muted"
              >
                <span className="grid size-6 shrink-0 place-items-center rounded-md bg-accent">
                  <Plus aria-hidden="true" className="size-4" />
                </span>
                <span className="min-w-0 truncate">Add “{typed}”</span>
              </button>
            </li>
          ) : null}
          {found.map((name) => (
            <li
              key={name}
              className="flex shrink-0 rounded-[14px] transition-colors hover:bg-muted"
            >
              <Checkbox
                checked={value.includes(name)}
                onCheckedChange={() => toggle(name)}
                className="min-h-11 min-w-0 flex-1 px-2.5"
              >
                {name}
              </Checkbox>
            </li>
          ))}
        </ul>
        <Button onClick={() => setOpen(false)}>Done</Button>
      </ChoicePanel>
    </div>
  )
}
