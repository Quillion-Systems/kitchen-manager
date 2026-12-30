import { MEAL_PLAN_LIMITS, type MealSlotRow, slotNameProblem } from "@kitchen-manager/powersync"
import { ArrowDown, ArrowUp, ChevronLeft, Lock, Plus, Trash2 } from "lucide-react"
import { type FormEvent, type ReactNode, useState } from "react"
import { Button } from "./button"
import { Field } from "./field"
import { IconButton } from "./icon-button"
import { Input } from "./input"

// The meals a day is split into: rename, reorder, add, remove. Other always
// comes last and can't be changed. The callbacks line up with addSlot,
// renameSlot, moveSlot and deleteSlot.

export type MealSlotSettingsProps = {
  slots: MealSlotRow[]
  // Says that changes show for everyone.
  sharedHousehold?: boolean
  onRename: (slot: MealSlotRow, name: string) => void
  onMove: (slots: MealSlotRow[], index: number, delta: -1 | 1) => void
  onAdd: (name: string) => void
  onRemove: (slot: MealSlotRow) => void
  onBack?: () => void
  // A Toast, floated above everything else, e.g. Undo after removing.
  toast?: ReactNode
}

export function MealSlotSettings({
  slots,
  sharedHousehold = false,
  onRename,
  onMove,
  onAdd,
  onRemove,
  onBack,
  toast,
}: MealSlotSettingsProps) {
  const [name, setName] = useState("")
  const problem = name.trim() ? slotNameProblem(name, slots) : null

  function add(event: FormEvent) {
    event.preventDefault()
    if (!name.trim() || problem) return
    onAdd(name.trim())
    setName("")
  }

  return (
    <div className="flex w-full max-w-2xl flex-col gap-5 pb-20">
      {onBack ? (
        <Button variant="ghost" size="sm" className="-ml-3 h-11 self-start" onClick={onBack}>
          <ChevronLeft aria-hidden="true" className="size-4" />
          Meal plan
        </Button>
      ) : null}
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground">Meal slots</h1>
        <p className="max-w-[60ch] text-base text-muted-foreground">
          Each day is split into these, in this order.
          {sharedHousehold ? " Changes show for everyone in your household." : ""}
        </p>
      </div>

      <ul className="flex flex-col gap-2">
        {slots.map((slot, index) => (
          <SlotRow
            key={slot.id}
            slot={slot}
            slots={slots}
            index={index}
            onRename={onRename}
            onMove={onMove}
            onRemove={onRemove}
          />
        ))}
        <li className="flex min-h-15 items-center gap-3 rounded-3xl border border-dashed border-input px-6 py-3 text-sm text-muted-foreground">
          <Lock aria-hidden="true" className="size-4 shrink-0" />
          {slots.length ? (
            <span>
              <b className="text-foreground">Other</b> always comes last. Entries from a slot you
              remove move here.
            </span>
          ) : (
            <span>With no slots, each day is one plain list.</span>
          )}
        </li>
      </ul>

      <form onSubmit={add} className="flex flex-col gap-3">
        <Field
          label="New slot"
          autoComplete="off"
          maxLength={MEAL_PLAN_LIMITS.slotName}
          value={name}
          onChange={(event) => setName(event.target.value)}
          error={problem}
          hint="For example, Packed lunch or Second breakfast"
        />
        <Button
          type="submit"
          variant="soft"
          disabled={!name.trim() || !!problem}
          className="gap-2 self-start"
        >
          <Plus aria-hidden="true" className="size-4" />
          Add slot
        </Button>
      </form>

      {toast ? (
        <div className="fixed inset-x-3 bottom-24 z-30 flex justify-center md:bottom-8">
          {toast}
        </div>
      ) : null}
    </div>
  )
}

function SlotRow({
  slot,
  slots,
  index,
  onRename,
  onMove,
  onRemove,
}: { slot: MealSlotRow; index: number } & Pick<
  MealSlotSettingsProps,
  "slots" | "onRename" | "onMove" | "onRemove"
>) {
  // What's typed, until it's saved on leaving the field.
  const [draft, setDraft] = useState<string | null>(null)
  const problem = draft === null ? null : slotNameProblem(draft, slots, slot.id)

  function save() {
    if (draft === null || problem) return
    if (draft.trim() !== slot.name) onRename(slot, draft.trim())
    setDraft(null)
  }

  return (
    <li className="flex flex-col gap-1 rounded-3xl border border-border bg-surface p-2">
      <div className="flex items-center gap-1">
        <Input
          value={draft ?? slot.name}
          invalid={!!problem}
          aria-invalid={!!problem}
          aria-label={`Name of ${slot.name}`}
          autoComplete="off"
          maxLength={MEAL_PLAN_LIMITS.slotName}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={save}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur()
            if (event.key === "Escape") setDraft(null)
          }}
          className="min-w-0 flex-1 font-semibold"
        />
        <IconButton
          variant="ghost"
          aria-label={`Move ${slot.name} up`}
          disabled={index === 0}
          onClick={() => onMove(slots, index, -1)}
          className="ml-1 size-11! shrink-0"
        >
          <ArrowUp />
        </IconButton>
        <IconButton
          variant="ghost"
          aria-label={`Move ${slot.name} down`}
          disabled={index === slots.length - 1}
          onClick={() => onMove(slots, index, 1)}
          className="size-11! shrink-0"
        >
          <ArrowDown />
        </IconButton>
        <IconButton
          variant="ghost"
          aria-label={`Remove ${slot.name}`}
          onClick={() => onRemove(slot)}
          className="size-11! shrink-0 text-destructive!"
        >
          <Trash2 />
        </IconButton>
      </div>
      {problem ? (
        <p role="alert" className="px-3 pb-1 text-sm text-destructive">
          {problem}
        </p>
      ) : null}
    </li>
  )
}
