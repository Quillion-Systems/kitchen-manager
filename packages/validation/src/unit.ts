import { z } from "zod"

// A standard unit of measurement (g, kg, cup, each, …). Global reference data
// seeded by migrations; the API exposes them as a read-only list.
//
// Households can also name units for one product ("bottle", "big bag") — see
// newProductUnitSchema. Those have category "product" and sync to devices but
// aren't in units.list.
//
// `category` tags each unit so same-category conversions (cup → mL) are
// derivable from `toBaseFactor` alone. Cross-category conversions (cup of
// flour → g) are substance-dependent: see newProductConversionSchema.
export const unitSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(100),
  abbreviation: z.string().min(1).max(20),
  category: z.enum(["mass", "volume", "count", "product"]),
  // Numeric columns come across the wire as either a number or a Postgres-
  // precise string, depending on the serializer; coerce handles both and
  // yields a JS number for consumers.
  toBaseFactor: z.coerce.number().positive(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
})

export type Unit = z.infer<typeof unitSchema>

// Identifies a single unit by id. Kept for symmetry with the other id
// schemas; not currently consumed by a router procedure.
export const unitIdSchema = z.object({ id: z.string().uuid() })

// A named unit for one product, e.g. "bottle". The id is client-minted so it can
// be created offline. What it holds comes from product conversions.
export const newProductUnitSchema = z.object({
  id: z.string().uuid(),
  productId: z.string().uuid(),
  name: z.string().trim().min(1).max(50),
})

export const renameProductUnitSchema = newProductUnitSchema.pick({ id: true, name: true })
