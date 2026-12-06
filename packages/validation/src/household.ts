import { z } from "zod"

// ISO 4217 code, e.g. "CAD". One per household, used for inventory prices.
export const currencySchema = z.string().regex(/^[A-Z]{3}$/, "Use a 3-letter currency code")

export const updateHouseholdSchema = z.object({
  currency: currencySchema,
})
