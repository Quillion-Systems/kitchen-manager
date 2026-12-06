import { z } from "zod"

// "1 `fromUnit` of this product = `amount` `toUnit`", e.g. 1 package = 500 g.
export const newProductConversionSchema = z.object({
  id: z.string().uuid(),
  productId: z.string().uuid(),
  fromUnitId: z.string().uuid(),
  amount: z.number().positive(),
  toUnitId: z.string().uuid(),
})

export const productConversionIdSchema = z.object({ id: z.string().uuid() })
