import type { AbstractPowerSyncDatabase } from "@powersync/common"

// Writing an inventory history entry, shared by history.ts (uses, corrections)
// and inventory.ts (moves and opening, logged alongside the item update).

export type EventKind = "used" | "wasted" | "adjusted" | "moved" | "opened"

export type EventFields = {
  kind: EventKind
  qty?: string | null
  unit_id?: string | null
  reason?: string | null
  location_id?: string | null
  occurred_at?: string
}

// Inserts an entry. `uuid()` is PowerSync's SQLite function. Takes a
// transaction too, so callers can log alongside another write.
export async function addEvent(
  db: Pick<AbstractPowerSyncDatabase, "execute">,
  inventoryId: string,
  fields: EventFields,
) {
  const now = new Date().toISOString()
  await db.execute(
    `INSERT INTO inventory_event
      (id, inventory_id, kind, qty, unit_id, reason, location_id, occurred_at, created_at, updated_at)
     VALUES (uuid(), ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      inventoryId,
      fields.kind,
      fields.qty ?? null,
      fields.unit_id ?? null,
      fields.reason ?? null,
      fields.location_id ?? null,
      fields.occurred_at ?? now,
      now,
      now,
    ],
  )
}
