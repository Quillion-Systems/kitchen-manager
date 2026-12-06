import { z } from "zod"

// "1 `fromUnit` of this product = `amount` `toUnit`", e.g. 1 bottle = 300 ml.
// Either unit can be a standard unit or one of the product's named units.
export const newProductConversionSchema = z.object({
  id: z.string().uuid(),
  productId: z.string().uuid(),
  fromUnitId: z.string().uuid(),
  amount: z.number().positive(),
  toUnitId: z.string().uuid(),
})

export const productConversionIdSchema = z.object({ id: z.string().uuid() })
