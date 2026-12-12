import type { useTRPCClient } from "@kitchen-manager/api-client"
import type {
  AbstractPowerSyncDatabase,
  PowerSyncBackendConnector,
  PowerSyncCredentials,
} from "@powersync/common"
import { UpdateType } from "@powersync/common"

// The imperative tRPC client (from useTRPCClient) — the write path PowerSync
// replays local mutations through. No new backend: this is the same API the UI
// uses, now driven by the sync engine instead of the UI directly.
type TrpcClient = ReturnType<typeof useTRPCClient>

// How the connector authenticates with the PowerSync service. Kept as a callback
// so this package stays free of app-specific auth/config code (the web app wires
// its auth-client + config in; a future mobile app would wire its own).
export type FetchCredentials = () => Promise<PowerSyncCredentials>

// tRPC error codes that a retry can't fix (bad input, gone, not ours). We drop
// the offending change instead of blocking the upload queue forever. Everything
// else (offline, 5xx) is transient — we rethrow so PowerSync retries.
const FATAL_CODES = new Set(["BAD_REQUEST", "NOT_FOUND", "CONFLICT", "FORBIDDEN"])

function isFatal(err: unknown): boolean {
  const code =
    err && typeof err === "object" && "data" in err
      ? (err as { data?: { code?: string } }).data?.code
      : undefined
  return typeof code === "string" && FATAL_CODES.has(code)
}

// Map a local product row's optional columns to API fields. Columns missing from
// the op stay undefined, which the API treats as "leave unchanged".
function productFields(data: Record<string, unknown>) {
  const amount = (value: unknown) =>
    value === undefined ? undefined : value === null ? null : Number(value)
  return {
    barcode: data.barcode as string | null | undefined,
    isNonFood: data.is_non_food === undefined ? undefined : Boolean(data.is_non_food),
    nutritionBasis: data.nutrition_basis as "g" | "ml" | "unit" | null | undefined,
    nutritionUnitId: data.nutrition_unit_id as string | null | undefined,
    servingSize: amount(data.serving_size),
    caloriesKcal: amount(data.calories_kcal),
    proteinG: amount(data.protein_g),
    carbsG: amount(data.carbs_g),
    sugarG: amount(data.sugar_g),
    fiberG: amount(data.fiber_g),
    fatG: amount(data.fat_g),
    saturatedFatG: amount(data.saturated_fat_g),
    sodiumMg: amount(data.sodium_mg),
    shelfLifeDays: amount(data.shelf_life_days),
    openedShelfLifeDays: amount(data.opened_shelf_life_days),
  }
}

// Recipe rows: columns missing from the op stay undefined ("leave unchanged").
const optionalText = (value: unknown) =>
  value === undefined ? undefined : value === null ? null : String(value)
const optionalNumber = (value: unknown) =>
  value === undefined ? undefined : value === null || value === "" ? null : Number(value)

function recipeFields(data: Record<string, unknown>) {
  return {
    description: optionalText(data.description),
    servings: optionalNumber(data.servings),
    prepMinutes: optionalNumber(data.prep_minutes),
    cookMinutes: optionalNumber(data.cook_minutes),
    notes: optionalText(data.notes),
    imageUrl: optionalText(data.image_url),
    sourceUrl: optionalText(data.source_url),
    yieldsProductId: optionalText(data.yields_product_id),
    yieldAmount: optionalNumber(data.yield_amount),
    yieldUnitId: optionalText(data.yield_unit_id),
  }
}

function ingredientFields(data: Record<string, unknown>) {
  return {
    productId: optionalText(data.product_id),
    name: optionalText(data.name),
    amount: optionalNumber(data.amount),
    unitId: optionalText(data.unit_id),
    unitText: optionalText(data.unit_text),
    note: optionalText(data.note),
    section: optionalText(data.section),
    position: optionalNumber(data.position) ?? undefined,
  }
}

function mealPlanEntryFields(data: Record<string, unknown>) {
  return {
    date: optionalText(data.date) ?? undefined,
    slotId: optionalText(data.slot_id),
    slotName: optionalText(data.slot_name),
    position: optionalNumber(data.position) ?? undefined,
    recipeId: optionalText(data.recipe_id),
    productId: optionalText(data.product_id),
    name: optionalText(data.name) ?? undefined,
    servings: optionalNumber(data.servings),
    amount: optionalNumber(data.amount),
    unitId: optionalText(data.unit_id),
    unitName: optionalText(data.unit_name),
  }
}

// Map a local inventory row's optional columns to API fields. Columns missing
// from the op stay undefined ("leave unchanged"); empty values become null.
function inventoryFields(data: Record<string, unknown>) {
  const text = (value: unknown) =>
    value === undefined ? undefined : value === null || value === "" ? null : String(value)
  const price = text(data.price)
  return {
    locationId: text(data.location_id),
    expiresAt: text(data.expires_at),
    // Required server-side; a missing value is left to the server default.
    purchasedAt: text(data.purchased_at) ?? undefined,
    openedAt: text(data.opened_at),
    price: price === undefined || price === null ? price : Number(price),
    notes: text(data.notes),
  }
}

// Build the connector PowerSync uses to talk to our backend. It needs two things:
// how to authenticate (fetchCredentials, supplied by the caller) and how to push
// local writes upstream (uploadData). Reads (the download path) are handled by
// the sync rules — nothing to do here.
export function createConnector(
  trpc: TrpcClient,
  fetchCredentials: FetchCredentials,
): PowerSyncBackendConnector {
  return {
    fetchCredentials,

    // Drain the local write queue one transaction at a time, mapping each row op
    // to the matching tRPC procedure. PowerSync calls this whenever there are
    // pending local changes and a connection is available.
    async uploadData(database: AbstractPowerSyncDatabase) {
      const tx = await database.getNextCrudTransaction()
      if (!tx) return

      try {
        for (const op of tx.crud) {
          const data = op.opData ?? {}

          if (op.table === "notes") {
            switch (op.op) {
              case UpdateType.PUT:
                // A locally-created note. create upserts on the client-minted id,
                // so a retried upload is idempotent.
                await trpc.notes.create.mutate({
                  id: op.id,
                  title: String(data.title ?? ""),
                  body: String(data.body ?? ""),
                })
                break
              case UpdateType.PATCH:
                // A field change — send only what changed.
                await trpc.notes.update.mutate({
                  id: op.id,
                  ...(data.title !== undefined ? { title: String(data.title) } : {}),
                  ...(data.body !== undefined ? { body: String(data.body) } : {}),
                })
                break
              case UpdateType.DELETE:
                // A local delete becomes a soft delete server-side; the tombstone
                // then removes the row from every device via the sync rules.
                await trpc.notes.softDelete.mutate({ id: op.id })
                break
            }
            continue
          }

          if (op.table === "product") {
            switch (op.op) {
              case UpdateType.PUT:
                // Server enforces the (household_id, lower(name)) unique
                // constraint; a CONFLICT here means another device wrote the
                // same name first — isFatal() drops the local row (the winning
                // row will sync back down). UI does a pre-check to avoid this
                // in the happy path.
                await trpc.products.create.mutate({
                  id: op.id,
                  name: String(data.name ?? ""),
                  ...productFields(data),
                })
                break
              case UpdateType.PATCH:
                await trpc.products.update.mutate({
                  id: op.id,
                  ...(data.name !== undefined ? { name: String(data.name) } : {}),
                  ...productFields(data),
                  brandId: data.brand_id as string | null | undefined,
                })
                break
              case UpdateType.DELETE:
                await trpc.products.softDelete.mutate({ id: op.id })
                break
            }
            continue
          }

          if (op.table === "brand") {
            // Brands are only ever created on the device (see product-units.ts).
            if (op.op === UpdateType.PUT) {
              await trpc.brands.create.mutate({ id: op.id, name: String(data.name ?? "") })
            }
            continue
          }

          if (op.table === "product_conversion") {
            // Never edited in place: a change is a delete + create.
            if (op.op === UpdateType.PUT) {
              await trpc.productConversions.create.mutate({
                id: op.id,
                productId: String(data.product_id ?? ""),
                fromUnitId: String(data.from_unit_id ?? ""),
                amount: Number(data.amount),
                toUnitId: String(data.to_unit_id ?? ""),
              })
            } else if (op.op === UpdateType.DELETE) {
              await trpc.productConversions.delete.mutate({ id: op.id })
            }
            continue
          }

          if (op.table === "location") {
            switch (op.op) {
              case UpdateType.PUT:
                await trpc.locations.create.mutate({ id: op.id, name: String(data.name ?? "") })
                break
              case UpdateType.PATCH:
                if (data.name !== undefined) {
                  await trpc.locations.rename.mutate({ id: op.id, name: String(data.name) })
                }
                break
              case UpdateType.DELETE:
                await trpc.locations.delete.mutate({ id: op.id })
                break
            }
            continue
          }

          if (op.table === "product_tag" || op.table === "recipe_tag") {
            const tags = op.table === "product_tag" ? trpc.productTags : trpc.recipeTags
            switch (op.op) {
              case UpdateType.PUT:
                await tags.create.mutate({ id: op.id, name: String(data.name ?? "") })
                break
              case UpdateType.PATCH:
                // A merge (see tags.ts) sets merged_into_id, then deletes the tag.
                if (typeof data.merged_into_id === "string") {
                  await tags.merge.mutate({ id: op.id, intoId: data.merged_into_id })
                } else if (data.name !== undefined) {
                  await tags.rename.mutate({ id: op.id, name: String(data.name) })
                }
                break
              case UpdateType.DELETE:
                await tags.delete.mutate({ id: op.id })
                break
            }
            continue
          }

          if (op.table === "product_tag_link") {
            // Never edited in place: retagging is an unlink + link.
            if (op.op === UpdateType.PUT) {
              await trpc.productTags.link.mutate({
                id: op.id,
                productId: String(data.product_id ?? ""),
                tagId: String(data.tag_id ?? ""),
              })
            } else if (op.op === UpdateType.DELETE) {
              await trpc.productTags.unlink.mutate({ id: op.id })
            }
            continue
          }

          if (op.table === "recipe_tag_link") {
            if (op.op === UpdateType.PUT) {
              await trpc.recipeTags.link.mutate({
                id: op.id,
                recipeId: String(data.recipe_id ?? ""),
                tagId: String(data.tag_id ?? ""),
              })
            } else if (op.op === UpdateType.DELETE) {
              await trpc.recipeTags.unlink.mutate({ id: op.id })
            }
            continue
          }

          if (op.table === "recipe") {
            switch (op.op) {
              case UpdateType.PUT:
                await trpc.recipes.create.mutate({
                  id: op.id,
                  title: String(data.title ?? ""),
                  ...recipeFields(data),
                })
                break
              case UpdateType.PATCH:
                await trpc.recipes.update.mutate({
                  id: op.id,
                  ...(data.title !== undefined ? { title: String(data.title) } : {}),
                  ...recipeFields(data),
                })
                break
              case UpdateType.DELETE:
                await trpc.recipes.delete.mutate({ id: op.id })
                break
            }
            continue
          }

          if (op.table === "recipe_ingredient") {
            switch (op.op) {
              case UpdateType.PUT:
                await trpc.recipes.ingredients.create.mutate({
                  id: op.id,
                  recipeId: String(data.recipe_id ?? ""),
                  ...ingredientFields(data),
                })
                break
              case UpdateType.PATCH:
                await trpc.recipes.ingredients.update.mutate({
                  id: op.id,
                  ...ingredientFields(data),
                })
                break
              case UpdateType.DELETE:
                await trpc.recipes.ingredients.delete.mutate({ id: op.id })
                break
            }
            continue
          }

          if (op.table === "recipe_step") {
            const step = {
              text: optionalText(data.text) ?? undefined,
              section: optionalText(data.section),
              position: optionalNumber(data.position) ?? undefined,
            }
            switch (op.op) {
              case UpdateType.PUT:
                await trpc.recipes.steps.create.mutate({
                  id: op.id,
                  recipeId: String(data.recipe_id ?? ""),
                  ...step,
                  text: step.text ?? "",
                })
                break
              case UpdateType.PATCH:
                await trpc.recipes.steps.update.mutate({ id: op.id, ...step })
                break
              case UpdateType.DELETE:
                await trpc.recipes.steps.delete.mutate({ id: op.id })
                break
            }
            continue
          }

          if (op.table === "meal_slot") {
            const slot = {
              name: optionalText(data.name) ?? undefined,
              position: optionalNumber(data.position) ?? undefined,
            }
            switch (op.op) {
              case UpdateType.PUT:
                // CONFLICT when another device took the name first; the UI
                // checks names locally to avoid it in the happy path.
                await trpc.mealSlots.create.mutate({ id: op.id, ...slot, name: slot.name ?? "" })
                break
              case UpdateType.PATCH:
                await trpc.mealSlots.update.mutate({ id: op.id, ...slot })
                break
              case UpdateType.DELETE:
                await trpc.mealSlots.delete.mutate({ id: op.id })
                break
            }
            continue
          }

          if (op.table === "meal_plan_entry") {
            const entry = mealPlanEntryFields(data)
            switch (op.op) {
              case UpdateType.PUT:
                await trpc.mealPlan.create.mutate({
                  id: op.id,
                  // A personal entry carries its owner. The server only reads
                  // "personal" from it and makes the signed-in person the owner.
                  personal: Boolean(data.owner_id),
                  ...entry,
                  date: entry.date ?? "",
                  name: entry.name ?? "",
                })
                break
              case UpdateType.PATCH:
                await trpc.mealPlan.update.mutate({ id: op.id, ...entry })
                break
              case UpdateType.DELETE:
                await trpc.mealPlan.delete.mutate({ id: op.id })
                break
            }
            continue
          }

          if (op.table === "household") {
            // The row is created server-side at sign-up; devices only set the currency.
            if (op.op === UpdateType.PATCH && typeof data.currency === "string") {
              await trpc.households.update.mutate({ currency: data.currency })
            }
            continue
          }

          if (op.table === "inventory") {
            switch (op.op) {
              case UpdateType.PUT:
                // Create or offline-retry upsert. Client minted the id; server
                // uses onConflictDoUpdate so repeated uploads are idempotent.
                await trpc.inventory.create.mutate({
                  id: op.id,
                  productId: String(data.product_id ?? ""),
                  qty: Number(data.qty ?? 0),
                  unitId: String(data.unit_id ?? ""),
                  ...inventoryFields(data),
                })
                break
              case UpdateType.PATCH:
                // Only send the fields that changed. productId is intentionally
                // immutable at the API, so it's never sent.
                await trpc.inventory.update.mutate({
                  id: op.id,
                  ...(data.qty !== undefined ? { qty: Number(data.qty) } : {}),
                  ...(data.unit_id !== undefined ? { unitId: String(data.unit_id) } : {}),
                  ...inventoryFields(data),
                })
                break
              case UpdateType.DELETE:
                await trpc.inventory.softDelete.mutate({ id: op.id })
                break
            }
          }

          if (op.table === "inventory_event") {
            const amount = (value: unknown) =>
              value === undefined || value === null ? value : Number(value)
            switch (op.op) {
              case UpdateType.PUT:
                await trpc.inventoryEvents.create.mutate({
                  id: op.id,
                  inventoryId: String(data.inventory_id ?? ""),
                  kind: data.kind as "used" | "wasted" | "adjusted" | "moved" | "opened",
                  qty: amount(data.qty),
                  unitId: data.unit_id as string | null | undefined,
                  reason: data.reason as "expired" | "spoiled" | "other" | null | undefined,
                  locationId: data.location_id as string | null | undefined,
                  occurredAt: data.occurred_at as string | undefined,
                })
                break
              case UpdateType.PATCH:
                await trpc.inventoryEvents.update.mutate({
                  id: op.id,
                  qty: amount(data.qty) ?? undefined,
                  unitId: (data.unit_id as string | null | undefined) ?? undefined,
                  reason: data.reason as "expired" | "spoiled" | "other" | null | undefined,
                  occurredAt: data.occurred_at as string | undefined,
                })
                break
              case UpdateType.DELETE:
                await trpc.inventoryEvents.softDelete.mutate({ id: op.id })
                break
            }
            continue
          }

          if (op.table === "unit") {
            // Only named units are written on a device; standard units are
            // server-managed reference data.
            switch (op.op) {
              case UpdateType.PUT:
                await trpc.productUnits.create.mutate({
                  id: op.id,
                  productId: String(data.product_id ?? ""),
                  name: String(data.name ?? ""),
                })
                break
              case UpdateType.PATCH:
                if (data.name !== undefined) {
                  await trpc.productUnits.rename.mutate({ id: op.id, name: String(data.name) })
                }
                break
              case UpdateType.DELETE:
                await trpc.productUnits.delete.mutate({ id: op.id })
                break
            }
          }
        }
        await tx.complete()
      } catch (err) {
        if (isFatal(err)) {
          // Can't ever succeed — drop this batch so the queue keeps moving.
          console.error("PowerSync: discarding un-uploadable change", err)
          await tx.complete()
          return
        }
        // Transient — leave it on the queue; PowerSync backs off and retries.
        throw err
      }
    },
  }
}
