import { Check } from "lucide-react"
import { useState } from "react"

export type ChecklistItem = {
  id: string
  label: string
  checked?: boolean
}

export type ChecklistProps = {
  eyebrow?: string
  items: ReadonlyArray<ChecklistItem>
  onToggle?: (id: string, nextChecked: boolean) => void
  className?: string
}

export function Checklist({
  eyebrow = "Checklist · Sunday meal prep",
  items: initialItems,
  onToggle,
  className,
}: ChecklistProps) {
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(initialItems.map((item) => [item.id, !!item.checked])),
  )

  const total = initialItems.length
  const doneCount = initialItems.filter((item) => checkedMap[item.id]).length
  const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0

  function toggle(id: string) {
    const next = !checkedMap[id]
    setCheckedMap((prev) => ({ ...prev, [id]: next }))
    onToggle?.(id, next)
  }

  return (
    <div
      className={`flex w-full flex-col gap-4 rounded-3xl border border-border bg-surface p-5 sm:p-7 ${className ?? ""}`}
    >
      {eyebrow ? (
        <div className="text-xs uppercase tracking-[0.06em] text-forest-700">{eyebrow}</div>
      ) : null}

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2 text-sm">
          <span className="font-semibold tabular-nums text-foreground">
            {doneCount} of {total} done
          </span>
          <span className="tabular-nums text-forest-700">{pct}%</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-200"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      <div className="flex flex-col gap-1">
        {initialItems.map((item) => {
          const checked = !!checkedMap[item.id]
          return (
            <label
              key={item.id}
              className="flex min-h-14 w-full cursor-pointer items-center gap-3.5 rounded-2xl px-3.5 py-2.5 text-left transition-colors hover:bg-background focus-within:ring-3 focus-within:ring-accent"
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => toggle(item.id)}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={`flex size-6 shrink-0 items-center justify-center rounded-lg border-[1.5px] transition-colors ${
                  checked
                    ? "border-primary bg-primary text-accent"
                    : "border-input bg-input-background"
                }`}
              >
                {checked ? <Check className="size-3.5 stroke-[2.75]" /> : null}
              </span>
              <span
                className={`text-sm leading-snug ${
                  checked ? "text-muted-foreground line-through" : "text-foreground"
                }`}
              >
                {item.label}
              </span>
            </label>
          )
        })}
      </div>
    </div>
  )
}
