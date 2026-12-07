import { z } from "zod"

// Product tags ("Soda", "Cheese") and the links putting them on products. Ids
// are client-minted, so tagging works offline.
const tagName = z.string().trim().min(1).max(50)

export const newProductTagSchema = z.object({ id: z.string().uuid(), name: tagName })
export const renameProductTagSchema = newProductTagSchema
export const productTagIdSchema = z.object({ id: z.string().uuid() })

// Merge tag `id` into tag `intoId`: its products get `intoId`, and it goes.
export const mergeProductTagSchema = z.object({
  id: z.string().uuid(),
  intoId: z.string().uuid(),
})

export const newProductTagLinkSchema = z.object({
  id: z.string().uuid(),
  productId: z.string().uuid(),
  tagId: z.string().uuid(),
})
export const productTagLinkIdSchema = z.object({ id: z.string().uuid() })
