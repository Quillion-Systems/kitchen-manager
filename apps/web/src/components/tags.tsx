import { addTagName, filterCountLabel, TAG_NAME_MAX, type Tag } from "@kitchen-manager/powersync"
import { type KeyboardEvent, useId, useState } from "react"

// Tag chips and inputs shared by the Products, Inventory and Recipes screens.

const chipClass =
  "inline-flex items-center gap-1 rounded-full border border-neutral-700 px-2 py-0.5 text-xs text-neutral-300"

// A product's tags, read-only.
export function TagChips({ tags }: { tags: Tag[] }) {
  if (tags.length === 0) return null
  return (
    <span className="flex flex-wrap gap-1">
      {tags.map((tag) => (
        <span key={tag.id} className={chipClass}>
          {tag.name}
        </span>
      ))}
    </span>
  )
}

// Choose a product's tags: type to find or create one (Enter or comma adds it),
// ✕ removes one. Typed text that wasn't added yet is added when the field
// loses focus, so it isn't lost when the user goes straight to Save.
export function TagInput({
  value,
  onChange,
  suggestions,
  placeholder = "e.g. Soda, Cheese",
}: {
  value: string[]
  onChange: (tags: string[]) => void
  suggestions: string[]
  placeholder?: string
}) {
  const id = useId()
  const [draft, setDraft] = useState("")
  const commit = () => {
    if (draft.trim()) onChange(addTagName(value, draft))
    setDraft("")
  }
  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if ((event.key === "Enter" || event.key === ",") && draft.trim()) {
      event.preventDefault()
      commit()
    } else if (event.key === "Backspace" && !draft && value.length > 0) {
      onChange(value.slice(0, -1))
    }
  }
  const chosen = new Set(value.map((v) => v.toLowerCase()))
  return (
    <div className="space-y-1">
      <label htmlFor={`${id}-tags`} className="text-xs text-neutral-400">
        Tags
      </label>
      <div className="flex flex-wrap items-center gap-1 rounded-lg border border-neutral-700 bg-neutral-950 px-2 py-1.5 focus-within:border-sky-500">
        {value.map((name) => (
          <span key={name.toLowerCase()} className={chipClass}>
            {name}
            <button
              type="button"
              onClick={() => onChange(value.filter((v) => v !== name))}
              aria-label={`Remove tag ${name}`}
              className="text-neutral-500 hover:text-red-400"
            >
              ✕
            </button>
          </span>
        ))}
        <input
          id={`${id}-tags`}
          list={`${id}-tag-options`}
          value={draft}
          maxLength={TAG_NAME_MAX}
          onChange={(e) => setDraft(e.target.value.replace(",", ""))}
          onKeyDown={onKeyDown}
          onBlur={commit}
          placeholder={value.length ? "" : placeholder}
          className="min-w-24 flex-1 bg-transparent px-1 py-0.5 text-sm text-neutral-100 outline-none"
        />
        <datalist id={`${id}-tag-options`}>
          {suggestions
            .filter((s) => !chosen.has(s.toLowerCase()))
            .map((s) => (
              <option key={s} value={s} />
            ))}
        </datalist>
      </div>
    </div>
  )
}

// A row of tags to filter a list by. Picking several shows items with any of
// them. Shows nothing when no tags are in use.
export function TagFilter({
  tags,
  selected,
  onToggle,
  onClear,
  shown,
  total,
}: {
  tags: Tag[]
  selected: ReadonlySet<string>
  onToggle: (id: string) => void
  onClear: () => void
  shown: number
  total: number
}) {
  if (tags.length === 0) return null
  return (
    <div className="mb-4 space-y-2">
      <fieldset className="flex flex-wrap gap-2">
        <legend className="sr-only">Filter by tag</legend>
        {tags.map((tag) => {
          const on = selected.has(tag.id)
          return (
            <button
              key={tag.id}
              type="button"
              onClick={() => onToggle(tag.id)}
              aria-pressed={on}
              className={`rounded-full border px-3 py-1 text-xs transition ${
                on
                  ? "border-sky-500 bg-sky-500/15 text-sky-300"
                  : "border-neutral-700 text-neutral-400 hover:border-neutral-500"
              }`}
            >
              {tag.name}
            </button>
          )
        })}
      </fieldset>
      {selected.size > 0 ? (
        <p className="flex gap-3 text-xs text-neutral-500">
          <span role="status">{filterCountLabel(shown, total)}</span>
          <button type="button" onClick={onClear} className="text-sky-400 hover:underline">
            Clear
          </button>
        </p>
      ) : null}
    </div>
  )
}
