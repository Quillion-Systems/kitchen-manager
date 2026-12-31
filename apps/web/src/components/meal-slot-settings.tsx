import {
  MEAL_PLAN_LIMITS,
  type MealSlotRow,
  putBefore,
  slotNameProblem,
} from "@kitchen-manager/powersync"
import { ChevronLeft, Lock, Plus, Trash2 } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { type FormEvent, type ReactNode, type Ref, useEffect, useRef, useState } from "react"
import { Button } from "./button"
import { DragGrip } from "./drag-grip"
import { useDragList } from "./drag-list"
import { Field } from "./field"
import { IconButton } from "./icon-button"
import { Input } from "./input"
import { EXIT, SPRING } from "./motion"
import { usePhone } from "./swipe-row"
import { ToastArea } from "./toast-area"

// The meals a day is split into: rename, drag to reorder, add, remove. Other
// always comes last and can't be changed. The callbacks line up with addSlot,
// renameSlot, placeSlot and deleteSlot.

export type MealSlotSettingsProps = {
  slots: MealSlotRow[]
  // Says that changes show for everyone.
  sharedHousehold?: boolean
  onRename: (slot: MealSlotRow, name: string) => void
  // Moves a slot in front of another one, or to the end when `before` is null.
  onMove: (slot: MealSlotRow, before: string | null) => void
  onAdd: (name: string) => void
  onRemove: (slot: MealSlotRow) => void
  onBack?: () => void
  // A Toast, floated above everything else, e.g. Undo after removing. Give it a
  // `key` that changes with each message.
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
  const box = useRef<HTMLDivElement>(null)
  // While one is dragged, the list shows where it would land.
  const [drag, setDrag] = useState<{ id: string; before: string | null; held: boolean } | null>(
    null,
  )
  const handlers = useDragList(box, {
    onOver: (id, _zone, before) => setDrag({ id, before, held: true }),
    onDrop() {
      const slot = slots.find((s) => s.id === drag?.id)
      if (!drag || !slot) return setDrag(null)
      const moved = putBefore(slots, slot.id, drag.before)
      if (moved.every((s, i) => s === slots[i])) return setDrag(null)
      setDrag({ ...drag, held: false })
      onMove(slot, drag.before)
    },
    onCancel: () => setDrag(null),
  })
  // Once dropped, it stays where it landed until the saved slots come back.
  // biome-ignore lint/correctness/useExhaustiveDependencies: new slots are what end it.
  useEffect(() => setDrag((now) => (now?.held ? now : null)), [slots])
  const shown = drag ? putBefore(slots, drag.id, drag.before) : slots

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

      <div ref={box} {...handlers} className="flex flex-col gap-2">
        <ul data-zone="slots" className="flex flex-col gap-2 empty:hidden">
          <AnimatePresence initial={false} mode="popLayout">
            {shown.map((slot, index) => (
              <SlotRow
                key={slot.id}
                slot={slot}
                slots={shown}
                held={!!drag?.held && drag.id === slot.id}
                onRename={onRename}
                onStep={(delta) => {
                  if (!shown[index + delta]) return
                  onMove(slot, shown[delta === -1 ? index - 1 : index + 2]?.id ?? null)
                }}
                onRemove={onRemove}
              />
            ))}
          </AnimatePresence>
        </ul>
        <motion.p
          layout="position"
          transition={SPRING}
          className="flex min-h-15 items-center gap-3 rounded-3xl border border-dashed border-input px-6 py-3 text-sm text-muted-foreground"
        >
          <Lock aria-hidden="true" className="size-4 shrink-0" />
          {slots.length ? (
            <span>
              <b className="text-foreground">Other</b> always comes last. Entries from a slot you
              remove move here.
            </span>
          ) : (
            <span>With no slots, each day is one plain list.</span>
          )}
        </motion.p>
      </div>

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

      <ToastArea>{toast}</ToastArea>
    </div>
  )
}

function SlotRow({
  slot,
  slots,
  held,
  onRename,
  onStep,
  onRemove,
  ref,
}: {
  slot: MealSlotRow
  slots: MealSlotRow[]
  // Being dragged: a gap where it would land.
  held: boolean
  onStep: (delta: -1 | 1) => void
  ref?: Ref<HTMLLIElement>
} & Pick<MealSlotSettingsProps, "onRename" | "onRemove">) {
  const phone = usePhone()
  const grip = <DragGrip name={slot.name} onMove={onStep} />
  // What's typed, until it's saved on leaving the field.
  const [draft, setDraft] = useState<string | null>(null)
  const problem = draft === null ? null : slotNameProblem(draft, slots, slot.id)

  function save() {
    if (draft === null || problem) return
    if (draft.trim() !== slot.name) onRename(slot, draft.trim())
    setDraft(null)
  }

  return (
    <motion.li
      ref={ref}
      layout="position"
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95, transition: EXIT }}
      transition={SPRING}
      data-drag-id={slot.id}
      className={`group flex flex-col gap-1 rounded-3xl border p-2 md:cursor-grab ${
        held ? "border-dashed border-input bg-muted *:invisible" : "border-border bg-surface"
      }`}
    >
      <div className="flex items-center gap-1">
        {phone ? null : grip}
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
          aria-label={`Remove ${slot.name}`}
          onClick={() => onRemove(slot)}
          className="size-11! shrink-0 text-destructive!"
        >
          <Trash2 />
        </IconButton>
        {phone ? grip : null}
      </div>
      {problem ? (
        <p role="alert" className="px-3 pb-1 text-sm text-destructive">
          {problem}
        </p>
      ) : null}
    </motion.li>
  )
}
