import {
  type MealSlotRow,
  type PlanEntryRow,
  type PlanSpot,
  slotFor,
  withEntryAt,
} from "@kitchen-manager/powersync"
import { useEffect, useState } from "react"
import { type Drag, useDragArea } from "./DragArea"

// RN mirror of apps/web/src/components/meal-plan-drag.ts — dragging entries
// around the meal plan. Each meal is a DropZone made by `mealZone`, and each day
// one made by `dayZone`: dropped on a day rather than a meal, an entry keeps the
// meal it had.

const KEEP = "="
export const mealZone = (date: string, slot: MealSlotRow | null) => `${date}|${slot?.id ?? ""}`
export const dayZone = (date: string) => `${date}|${KEEP}`

// The entry being dragged and where it would land.
export type EntryLanding = Drag & { spot: PlanSpot }

// Whether it would land in this meal.
export const landsIn = (landing: EntryLanding | null, date: string, slot: MealSlotRow | null) =>
  !!landing && landing.spot.date === date && landing.spot.slot?.id === slot?.id

export function useEntryDrag(
  entries: PlanEntryRow[],
  slots: MealSlotRow[],
  onMove: (entry: PlanEntryRow, spot: PlanSpot) => void,
) {
  // Once dropped, it stays where it landed until the saved entries come back.
  const [placed, setPlaced] = useState<{ id: string; spot: PlanSpot } | null>(null)

  const spotOf = ({ id, zone, before }: Drag): PlanSpot | null => {
    const entry = entries.find((e) => e.id === id)
    if (!entry) return null
    const [date = "", slot = ""] = zone.split("|")
    const to = slot === KEEP ? slotFor(entry, slots) : slot
    return { date, slot: slots.find((s) => s.id === to) ?? null, before }
  }

  const { drag, scroll, host } = useDragArea((dropped) => {
    const entry = entries.find((e) => e.id === dropped.id)
    const spot = spotOf(dropped)
    if (!entry || !spot) return
    const meal = (all: PlanEntryRow[]) =>
      all
        .filter((e) => e.date === spot.date && slotFor(e, slots) === (spot.slot?.id ?? null))
        .map((e) => e.id)
        .join()
    if (meal(entries) === meal(withEntryAt(entries, entry.id, spot))) return
    setPlaced({ id: entry.id, spot })
    onMove(entry, spot)
  })

  // biome-ignore lint/correctness/useExhaustiveDependencies: new entries are what end it.
  useEffect(() => setPlaced(null), [entries])
  useEffect(() => {
    if (!placed) return
    const timer = setTimeout(() => setPlaced(null), 2000)
    return () => clearTimeout(timer)
  }, [placed])

  const spot = drag && spotOf(drag)
  return {
    scroll,
    host,
    entries: placed ? withEntryAt(entries, placed.id, placed.spot) : entries,
    landing: drag && spot ? { ...drag, spot } : null,
    // Changes when one is dropped, so rows take their new places at once.
    settled: placed ? `${placed.id}|${placed.spot.date}|${placed.spot.before}` : "",
  }
}
