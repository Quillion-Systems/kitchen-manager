import { z } from "zod"

// Something that happened to an inventory item after it was added. The amount
// left is calculated from these (see the inventory_event table in apps/api).
export const INVENTORY_EVENT_KINDS = ["used", "wasted", "adjusted", "moved", "opened"] as const
export const WASTE_REASONS = ["expired", "spoiled", "other"] as const

export const inventoryEventKindSchema = z.enum(INVENTORY_EVENT_KINDS)
export const wasteReasonSchema = z.enum(WASTE_REASONS)

export type InventoryEventKind = z.infer<typeof inventoryEventKindSchema>
export type WasteReason = z.infer<typeof wasteReasonSchema>

const amount = z.coerce.number().finite()

// What a client sends to log an event. The id is client-minted so an event can
// be logged offline. Which fields apply depends on the kind; the refinement
// keeps them consistent (the database checks the same rules).
export const newInventoryEventSchema = z
  .object({
    id: z.string().uuid(),
    inventoryId: z.string().uuid(),
    kind: inventoryEventKindSchema,
    qty: amount.nullable().optional(),
    unitId: z.string().uuid().nullable().optional(),
    reason: wasteReasonSchema.nullable().optional(),
    locationId: z.string().uuid().nullable().optional(),
    occurredAt: z.string().datetime().optional(),
  })
  .superRefine((event, ctx) => {
    const problem = eventProblem(event)
    if (problem) ctx.addIssue({ code: "custom", message: problem })
  })

export type NewInventoryEvent = z.infer<typeof newInventoryEventSchema>

function eventProblem(event: {
  kind: InventoryEventKind
  qty?: number | null
  unitId?: string | null
  reason?: string | null
  locationId?: string | null
}): string | null {
  const hasAmount = event.qty !== undefined && event.qty !== null && Boolean(event.unitId)
  switch (event.kind) {
    case "used":
    case "wasted":
      if (!hasAmount || !((event.qty as number) > 0)) return "An amount more than zero is required"
      break
    case "adjusted":
      if (!hasAmount || event.qty === 0) return "A non-zero correction is required"
      break
    default:
      if (event.qty != null || event.unitId) return `A ${event.kind} entry has no amount`
  }
  if (event.reason && event.kind !== "wasted") return "Only wasted entries have a reason"
  if (event.locationId && event.kind !== "moved") return "Only moved entries have a location"
  return null
}

// Fixing a logged amount: any of these may change. The kind can't, so a
// "moved" or "opened" entry has nothing to edit (remove it instead).
export const updateInventoryEventSchema = z.object({
  id: z.string().uuid(),
  qty: amount.optional(),
  unitId: z.string().uuid().optional(),
  reason: wasteReasonSchema.nullable().optional(),
  occurredAt: z.string().datetime().optional(),
})

export type UpdateInventoryEvent = z.infer<typeof updateInventoryEventSchema>

export const inventoryEventIdSchema = z.object({ id: z.string().uuid() })
