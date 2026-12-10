import { Plus, X } from "lucide-react"
import { type FormEvent, type ReactNode, useState } from "react"
import { Badge } from "./badge"
import { Button } from "./button"
import { Checkbox } from "./checkbox"
import { IconButton } from "./icon-button"
import { Input } from "./input"

// The Thyme shopping list: a surface card with a title + remaining-count pill,
// an "add item" field, items grouped by aisle, and a collapsed "In the basket"
// section for ticked-off items. Built from the Components-v2 primitives
// (Checkbox, Badge, Input, IconButton, Button) so it inherits their tokens.
//
// Controlled: the parent owns `items` and persists changes. Every callback is
// optional; leave one out and its affordance disappears (no `onAdd` hides the
// add field, no `onRemove` hides the × buttons, and so on).

export type ShoppingItemTag = {
  label: string
  // Same tones as Badge: "warning" for low stock, "danger" for out of stock,
  // "soft" for recipe sources ("For: Thai green curry").
  tone: "success" | "warning" | "danger" | "neutral" | "soft" | "primary"
}

export type ShoppingItem = {
  id: string
  name: string
  // Free-text quantity ("2", "500 g", "1 bunch"), shown in mono so mixed units
  // line up the way they do in the pantry table.
  qty?: string
  // Aisle / category heading. Items without one land under "Other".
  aisle?: string
  tag?: ShoppingItemTag
  checked: boolean
}

export type ShoppingListProps = {
  items: ShoppingItem[]
  title?: ReactNode
  onToggle?: (id: string, checked: boolean) => void
  onRemove?: (id: string) => void
  onAdd?: (name: string) => void
  onClearChecked?: () => void
  // Aisle display order. Aisles not listed sort alphabetically after these.
  aisleOrder?: string[]
  className?: string
}

const OTHER_AISLE = "Other"

export function ShoppingList({
  items,
  title = "Shopping list",
  onToggle,
  onRemove,
  onAdd,
  onClearChecked,
  aisleOrder = [],
  className,
}: ShoppingListProps) {
  const toBuy = items.filter((item) => !item.checked)
  const inBasket = items.filter((item) => item.checked)
  const groups = groupByAisle(toBuy, aisleOrder)

  return (
    <section
      className={`flex w-full flex-col gap-5 rounded-3xl border border-border bg-surface p-4 sm:p-6 ${className ?? ""}`}
    >
      <header className="flex items-center justify-between gap-3">
        <h2 className="text-2xl font-extrabold text-foreground">{title}</h2>
        <Badge variant={toBuy.length === 0 ? "success" : "soft"} dot={toBuy.length === 0}>
          {toBuy.length === 0 ? "All done" : `${toBuy.length} to buy`}
        </Badge>
      </header>

      {onAdd ? <AddItemField onAdd={onAdd} /> : null}

      {items.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="flex flex-col gap-5">
          {groups.map(([aisle, aisleItems]) => (
            <ShoppingListGroup key={aisle} label={aisle} count={aisleItems.length}>
              {aisleItems.map((item) => (
                <ShoppingListRow
                  key={item.id}
                  item={item}
                  onToggle={onToggle}
                  onRemove={onRemove}
                />
              ))}
            </ShoppingListGroup>
          ))}

          {inBasket.length > 0 ? (
            <ShoppingListGroup
              label="In the basket"
              count={inBasket.length}
              action={
                onClearChecked ? (
                  <Button variant="ghost" size="sm" onClick={onClearChecked}>
                    Clear
                  </Button>
                ) : null
              }
            >
              {inBasket.map((item) => (
                <ShoppingListRow
                  key={item.id}
                  item={item}
                  onToggle={onToggle}
                  onRemove={onRemove}
                />
              ))}
            </ShoppingListGroup>
          ) : null}
        </div>
      )}
    </section>
  )
}

export function ShoppingListGroup({
  label,
  count,
  action,
  children,
}: {
  label: string
  count?: number
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="flex flex-col">
      <div className="flex h-9 items-center justify-between gap-2">
        <span className="text-2xs font-normal uppercase tracking-[0.06em] text-forest-700">
          {label}
          {count !== undefined ? (
            <span className="ml-1.5 text-muted-foreground">{count}</span>
          ) : null}
        </span>
        {action}
      </div>
      <ul className="overflow-hidden rounded-2xl border border-border bg-input-background">
        {children}
      </ul>
    </div>
  )
}

export function ShoppingListRow({
  item,
  onToggle,
  onRemove,
}: {
  item: ShoppingItem
  onToggle?: (id: string, checked: boolean) => void
  onRemove?: (id: string) => void
}) {
  const nameClasses = item.checked
    ? "text-muted-foreground line-through decoration-forest-400"
    : "text-foreground"
  const qtyColor = item.checked ? "text-muted-foreground" : "text-foreground"
  return (
    <li className="flex min-h-[56px] items-center gap-2 border-t border-border px-3 py-2 first:border-t-0 sm:gap-3 sm:px-4">
      <Checkbox
        checked={item.checked}
        onCheckedChange={(checked) => onToggle?.(item.id, checked)}
        disabled={!onToggle}
        aria-label={`${item.checked ? "Unmark" : "Mark"} ${item.name} as bought`}
        className="min-w-0 flex-1"
      >
        <span className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1">
          <span className={`truncate text-sm font-bold ${nameClasses}`}>{item.name}</span>
          {item.tag && !item.checked ? (
            <Badge variant={item.tag.tone} dot={item.tag.tone !== "soft"}>
              {item.tag.label}
            </Badge>
          ) : null}
          {/* Phones: the quantity sits under the name, so long tags can't
              collide with it. From sm up it moves to the right-hand column. */}
          {item.qty ? (
            <span className={`basis-full text-sm font-medium tabular-nums sm:hidden ${qtyColor}`}>
              {item.qty}
            </span>
          ) : null}
        </span>
      </Checkbox>
      {item.qty ? (
        <span className={`hidden shrink-0 text-sm font-medium tabular-nums sm:inline ${qtyColor}`}>
          {item.qty}
        </span>
      ) : null}
      {onRemove ? (
        <IconButton
          variant="ghost"
          size="sm"
          aria-label={`Remove ${item.name}`}
          onClick={() => onRemove(item.id)}
          className="shrink-0 text-muted-foreground"
        >
          <X strokeWidth={2.5} />
        </IconButton>
      ) : null}
    </li>
  )
}

function AddItemField({ onAdd }: { onAdd: (name: string) => void }) {
  const [value, setValue] = useState("")
  const trimmed = value.trim()

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!trimmed) return
    onAdd(trimmed)
    setValue("")
  }

  return (
    <form onSubmit={submit} className="flex items-center gap-2">
      <div className="flex-1">
        <Input
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="Add an item, e.g. 2 lemons"
          aria-label="Add an item"
          leftSlot={<Plus className="size-5" />}
        />
      </div>
      <IconButton type="submit" variant="accent" aria-label="Add to list" disabled={!trimmed}>
        <Plus strokeWidth={2.5} />
      </IconButton>
    </form>
  )
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center gap-1 rounded-2xl border border-dashed border-input px-6 py-10 text-center">
      <p className="text-2xl font-extrabold text-foreground">Nothing on the list</p>
      <p className="text-sm text-muted-foreground">
        Add items above, or send ingredients here from a recipe.
      </p>
    </div>
  )
}

function groupByAisle(items: ShoppingItem[], order: string[]): Array<[string, ShoppingItem[]]> {
  const map = new Map<string, ShoppingItem[]>()
  for (const item of items) {
    const aisle = item.aisle ?? OTHER_AISLE
    const bucket = map.get(aisle)
    if (bucket) bucket.push(item)
    else map.set(aisle, [item])
  }
  const rank = (aisle: string) => {
    const index = order.indexOf(aisle)
    if (index !== -1) return index
    return aisle === OTHER_AISLE ? Number.POSITIVE_INFINITY : order.length
  }
  return [...map.entries()].sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b))
}
