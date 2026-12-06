import { z } from "zod"

// A place a household keeps things (Fridge, Freezer, Pantry, …). The id is
// client-minted, so a location can be created offline.
export const newLocationSchema = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(1).max(100),
})

export const updateLocationSchema = newLocationSchema

export const locationIdSchema = z.object({ id: z.string().uuid() })
