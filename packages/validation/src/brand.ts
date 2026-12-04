import { z } from "zod"

// The id is client-minted, so a brand can be created offline.
export const newBrandSchema = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(1).max(200),
})
