import {
  type ConversionRowData,
  formatPrice,
  type InventoryListRow,
  NUTRITION_FIELDS,
  type ProductHistoryRow,
  type ProductPlanRow,
  type ProductRecipeRow,
  type ProductRow,
  planDateLabel,
  roundAmount,
} from "@kitchen-manager/powersync"
import type { ProductDetailData } from "../components/ProductDetail"
import type { ProductHistoryEvent } from "../components/ProductHistory"
import type { ProductNutrition } from "../components/ProductView"
import {
  amountText,
  byExpiry,
  expiryOf,
  type PantryItem,
  totalText,
} from "../components/pantryItems"

// RN mirror of apps/web/src/lib/pantry-detail.ts. Maps synced rows onto the
// product page's display-ready shape. The Pantry screen queries; this only
// formats.

const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })
const camel = (snake: string) => snake.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase())

export function nutritionOf(
  row: ProductRow | undefined,
  unitName?: string,
): ProductNutrition | null {
  if (!row?.nutrition_basis) return null
  const nutrition: ProductNutrition = {
    basis: row.nutrition_basis,
    unitName,
    servingSize: row.serving_size,
  }
  for (const { column } of NUTRITION_FIELDS) {
    ;(nutrition as Record<string, unknown>)[camel(column)] = row[column]
  }
  return nutrition
}

const amountOf = (qty: string | null, unit: string | null) =>
  qty === null ? "" : amountText(Math.abs(roundAmount(Number(qty))), unit ?? "")

export function historyEvent(row: ProductHistoryRow): ProductHistoryEvent {
  const amount = amountOf(row.qty, row.unit_word)
  const base = { id: row.id, kind: row.kind, when: shortDate(row.occurred_at) }
  switch (row.kind) {
    case "used":
      return { ...base, label: `Used ${amount}` }
    case "wasted":
      return {
        ...base,
        label: `Threw out ${amount}`,
        detail: row.reason ? row.reason[0]?.toUpperCase() + row.reason.slice(1) : null,
      }
    case "adjusted":
      return {
        ...base,
        label: `Corrected the amount by ${Number(row.qty) < 0 ? "−" : "+"}${amount}`,
      }
    case "moved":
      return {
        ...base,
        label: "Moved",
        detail: row.location_name ? `To ${row.location_name}` : null,
      }
    default:
      return { ...base, label: "Opened" }
  }
}

export function productDetail({
  item,
  product,
  lots,
  currency,
  today,
  unitName,
  history,
  recipes,
  plan,
  conversions,
}: {
  item: PantryItem
  product: ProductRow | undefined
  // The item's purchases with something left, by id.
  lots: Map<string, InventoryListRow>
  currency: string | null
  today: string
  unitName?: string
  history: ProductHistoryRow[]
  recipes: ProductRecipeRow[]
  plan: ProductPlanRow[]
  conversions: ConversionRowData[]
}): ProductDetailData {
  const sorted = [...item.lots].sort(byExpiry)
  const first = sorted.find((lot) => lot.expiresOn)
  const recipe = (r: ProductRecipeRow) => {
    const amount = r.amount ? amountText(r.amount, r.unit_word ?? "") : null
    return {
      id: r.id,
      name: r.title,
      detail: r.makes
        ? amount
          ? `Makes ${amount}`
          : null
        : amount
          ? `${amount}${r.servings ? ` for ${r.servings} servings` : ""}`
          : null,
    }
  }
  return {
    name: item.name,
    brand: item.brand,
    isNonFood: item.isNonFood,
    shelfLifeDays: item.shelfLifeDays,
    openedShelfLifeDays: product?.opened_shelf_life_days ?? null,
    nutrition: nutritionOf(product, unitName),
    tags: item.tags,
    stock: {
      total: totalText(item),
      useFirst: first
        ? {
            ...(expiryOf(first.expiresOn, today) as { date: string; daysLeft: number }),
            location: first.place,
          }
        : null,
      lots: sorted.map((lot) => {
        const row = lots.get(lot.id)
        return {
          id: lot.id,
          amount: amountText(lot.quantity, lot.unit),
          location: lot.place,
          expires: expiryOf(lot.expiresOn, today),
          openedOn: row?.opened_at
            ? new Date(row.opened_at).toLocaleDateString(undefined, {
                month: "short",
                day: "numeric",
              })
            : null,
          price: row?.price ? formatPrice(row.price, currency) : null,
          notes: row?.notes,
        }
      }),
    },
    history: history.map(historyEvent),
    recipes: {
      uses: recipes.filter((r) => !r.makes).map(recipe),
      makes: recipes.filter((r) => r.makes).map(recipe),
    },
    mealPlan: plan.map((e) => ({
      id: e.id,
      kind: e.kind,
      name: e.name,
      day: e.date === today ? "Today" : planDateLabel(e.date),
      slot: e.slot_name,
      needs: e.amount ? amountText(e.amount, e.unit_word ?? "") : null,
    })),
    conversions: conversions.map((c) => ({
      id: c.id,
      from: `1 ${c.from_name}`,
      to: amountText(c.amount, c.to_name),
    })),
  }
}
