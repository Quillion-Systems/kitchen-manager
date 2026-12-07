import type { Nutrition } from "./domain"

// Open Food Facts product lookup.
//
// Community-maintained grocery database with a free public API — no key,
// generous rate limits, and great UPC/EAN coverage. We hit it only when our
// own household catalog misses the barcode; successful lookups get cached as
// a product row with source='open_food_facts' so the second scan is instant.
//
// Docs: https://openfoodfacts.github.io/openfoodfacts-server/api/
// Per their guidelines, send a descriptive User-Agent so admins can reach us
// if we misbehave on rate limits.

const OFF_USER_AGENT = "JustInThyme/1.0 (https://justinthymeapp.com)"
const OFF_TIMEOUT_MS = 5000

// Only ask for the fields we actually use — keeps the payload tiny and lets
// OFF skip computing the rest. `product_name_en` is the English-forced
// variant; `product_name` is the user's locale. Prefer the former so a
// Canadian scan doesn't come back in French.
const OFF_FIELDS = [
  "product_name",
  "product_name_en",
  "brands",
  "nutriments",
  "serving_quantity",
  "serving_quantity_unit",
  "product_quantity",
  "product_quantity_unit",
].join(",")

type OffApiResponse = {
  status?: 0 | 1
  product?: {
    product_name?: string | null
    product_name_en?: string | null
    brands?: string | null
    nutriments?: Record<string, unknown> | null
    serving_quantity?: unknown
    serving_quantity_unit?: string | null
    product_quantity?: unknown
    product_quantity_unit?: string | null
  } | null
}

export type OffLookupHit = {
  // Best guess at a human-readable name. If brands is present we prefix it:
  // "Lavazza — Oro" reads better than just "Oro" or just "Lavazza".
  name: string
  nutrition: Nutrition
  brand: string | null
  // What one package holds; `unit` is a unit.abbreviation.
  packageSize: { amount: number; unit: "g" | "mL" } | null
}

// The data is crowd-sourced: values can be missing, numeric strings, or
// nonsense. Anything that isn't a non-negative number becomes null (unknown).
function toAmount(value: unknown, scale = 1): number | null {
  if (typeof value !== "number" && (typeof value !== "string" || !value.trim())) return null
  const amount = Number(value) * scale
  if (!Number.isFinite(amount) || amount < 0) return null
  return Math.round(amount * 100) / 100
}

function toNutrition(product: NonNullable<OffApiResponse["product"]>): Nutrition {
  const nutriments = product.nutriments ?? {}
  // OFF's `_100g` fields mean "per 100 ml" for liquids, and its own
  // `nutrition_data_per` says "100g" either way — so go by the quantity unit.
  const unit = product.serving_quantity_unit || product.product_quantity_unit
  const nutritionBasis = unit === "g" || unit === "ml" ? unit : null
  return {
    nutritionBasis,
    nutritionUnitId: null,
    // Zero means "not filled in", and a serving is meaningless without a unit.
    servingSize: (nutritionBasis && toAmount(product.serving_quantity)) || null,
    caloriesKcal: toAmount(nutriments["energy-kcal_100g"]),
    proteinG: toAmount(nutriments.proteins_100g),
    carbsG: toAmount(nutriments.carbohydrates_100g),
    sugarG: toAmount(nutriments.sugars_100g),
    fiberG: toAmount(nutriments.fiber_100g),
    fatG: toAmount(nutriments.fat_100g),
    saturatedFatG: toAmount(nutriments["saturated-fat_100g"]),
    sodiumMg: toAmount(nutriments.sodium_100g, 1000), // OFF reports grams
  }
}

// Crowd-sourced, so the amount may be missing, a numeric string, or nonsense.
function toPackageSize(
  product: NonNullable<OffApiResponse["product"]>,
): OffLookupHit["packageSize"] {
  const amount = Number(product.product_quantity)
  if (!Number.isFinite(amount) || amount <= 0) return null
  if (product.product_quantity_unit === "g") return { amount, unit: "g" }
  if (product.product_quantity_unit === "ml") return { amount, unit: "mL" }
  return null
}

// Returns null on a confirmed miss (status 0 or 404). Throws on network /
// timeout / malformed response so the caller can decide how to surface it.
export async function lookupBarcodeOnOFF(code: string): Promise<OffLookupHit | null> {
  const trimmed = code.trim()
  if (!trimmed) return null

  const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(trimmed)}.json?fields=${OFF_FIELDS}`
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), OFF_TIMEOUT_MS)

  try {
    const response = await fetch(url, {
      headers: { "User-Agent": OFF_USER_AGENT, Accept: "application/json" },
      signal: controller.signal,
    })

    // 404 on the OFF side means the code isn't in their DB — treat as miss,
    // not an error.
    if (response.status === 404) return null
    if (!response.ok) {
      throw new Error(`Open Food Facts returned ${response.status}`)
    }

    const body = (await response.json()) as OffApiResponse
    if (body.status !== 1 || !body.product) return null

    const rawName = body.product.product_name_en?.trim() || body.product.product_name?.trim() || ""
    if (!rawName) return null

    const brand = body.product.brands?.split(",")[0]?.trim()
    const name =
      brand && !rawName.toLowerCase().startsWith(brand.toLowerCase())
        ? `${brand} — ${rawName}`
        : rawName

    return {
      name,
      nutrition: toNutrition(body.product),
      brand: brand || null,
      packageSize: toPackageSize(body.product),
    }
  } finally {
    clearTimeout(timer)
  }
}
