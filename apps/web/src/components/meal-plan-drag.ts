import {
  type MealSlotRow,
  type PlanEntryRow,
  type PlanSpot,
  slotFor,
  withEntryAt,
} from "@kitchen-manager/powersync"
import { type RefObject, useEffect, useState } from "react"
import { useDragList } from "./drag-list"

// Dragging entries around the meal plan. Each meal is a `data-zone` made by
// `mealZone`, and each day one made by `dayZone`: dropped on a day rather than
// a meal, an entry keeps the meal it had.

const KEEP = "="
export const mealZone = (date: string, slot: MealSlotRow | null) => `${date}|${slot?.id ?? ""}`
export const dayZone = (date: string) => `${date}|${KEEP}`

type Drag = { id: string; spot: PlanSpot; held: boolean }

export function useEntryDrag(
  root: RefObject<HTMLElement | null>,
  entries: PlanEntryRow[],
  slots: MealSlotRow[],
  onMove: (entry: PlanEntryRow, spot: PlanSpot) => void,
) {
  const [drag, setDrag] = useState<Drag | null>(null)
  const slotOf = (id: string | null) => slots.find((slot) => slot.id === id) ?? null

  const handlers = useDragList(root, {
    onOver(id, zone, before) {
      const entry = entries.find((e) => e.id === id)
      if (!entry) return
      const [date = "", slot = ""] = zone.split("|")
      const to = slotOf(slot === KEEP ? slotFor(entry, slots) : slot)
      setDrag({ id, held: true, spot: { date, slot: to, before } })
    },
    onDrop() {
      const entry = entries.find((e) => e.id === drag?.id)
      if (!drag || !entry) return setDrag(null)
      const { spot } = drag
      const meal = (all: PlanEntryRow[]) =>
        all
          .filter((e) => e.date === spot.date && slotFor(e, slots) === (spot.slot?.id ?? null))
          .map((e) => e.id)
          .join()
      if (meal(entries) === meal(withEntryAt(entries, drag.id, spot))) return setDrag(null)
      setDrag({ ...drag, held: false })
      onMove(entry, spot)
    },
    onCancel: () => setDrag(null),
  })

  // Once dropped, it stays where it landed until the saved entries come back.
  // biome-ignore lint/correctness/useExhaustiveDependencies: new entries are what end it.
  useEffect(() => setDrag((now) => (now?.held ? now : null)), [entries])
  const landed = !!drag && !drag.held
  useEffect(() => {
    if (!landed) return
    const timer = setTimeout(() => setDrag(null), 2000)
    return () => clearTimeout(timer)
  }, [landed])

  return {
    handlers,
    // The entries as they'd be if it were dropped now.
    entries: drag ? withEntryAt(entries, drag.id, drag.spot) : entries,
    heldId: drag?.held ? drag.id : null,
    // The day it's over.
    overDate: drag?.held ? drag.spot.date : null,
  }
}
