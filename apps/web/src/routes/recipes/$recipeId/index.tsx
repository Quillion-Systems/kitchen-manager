import {
  AMOUNT_EVENTS_QUERY,
  type AmountEvent,
  GRAPH_CONVERSIONS_QUERY,
  GRAPH_UNITS_QUERY,
  type GraphConversion,
  type GraphUnit,
  INVENTORY_LIST_QUERY,
  type IngredientRow,
  type InventoryListRow,
  productsInStock,
  RECIPE_INGREDIENTS_QUERY,
  RECIPE_QUERY,
  RECIPE_STEPS_QUERY,
  RECIPE_TAG_NAMES_QUERY,
  type RecipeRow,
  type StepRow,
} from "@kitchen-manager/powersync"
import { useQuery as usePowerSyncQuery } from "@powersync/react"
import { createFileRoute, Link } from "@tanstack/react-router"
import { RecipeView, type RecipeViewData } from "#/components/recipe-view"
import { SignedInPage } from "#/components/signed-in-page"

export const Route = createFileRoute("/recipes/$recipeId/")({ component: RecipePage })

function RecipePage() {
  const { recipeId } = Route.useParams()
  return (
    <SignedInPage
      back={{ to: "/recipes", label: "Recipes" }}
      signedOutText="to see your household's recipes."
    >
      <Recipe id={recipeId} />
    </SignedInPage>
  )
}

// "2 jar Bolognese", or just "Bolognese" with no amount.
function makesLabel(row: RecipeRow): string | undefined {
  if (!row.yields_name) return undefined
  const amount = row.yield_amount != null ? `${row.yield_amount} ${row.yield_unit_name ?? ""}` : ""
  return `${amount.trim()} ${row.yields_name}`.trim()
}

// Live: edits on this device or synced from another show straight away.
function Recipe({ id }: { id: string }) {
  const { data: rows, isLoading } = usePowerSyncQuery<RecipeRow>(RECIPE_QUERY, [id])
  const { data: ingredients } = usePowerSyncQuery<IngredientRow>(RECIPE_INGREDIENTS_QUERY, [id])
  const { data: steps } = usePowerSyncQuery<StepRow>(RECIPE_STEPS_QUERY, [id])
  const { data: tags } = usePowerSyncQuery<{ name: string }>(RECIPE_TAG_NAMES_QUERY, [id])
  // For the In stock / Out badges: what's left of each product.
  const { data: inventory } = usePowerSyncQuery<InventoryListRow>(INVENTORY_LIST_QUERY)
  const { data: events } = usePowerSyncQuery<AmountEvent>(AMOUNT_EVENTS_QUERY)
  const { data: units } = usePowerSyncQuery<GraphUnit>(GRAPH_UNITS_QUERY)
  const { data: conversions } = usePowerSyncQuery<GraphConversion>(GRAPH_CONVERSIONS_QUERY)

  const row = rows[0]
  if (isLoading) return <p className="text-sm text-neutral-500">Loading…</p>
  if (!row) {
    return (
      <p className="text-sm text-neutral-400">
        This recipe was deleted.{" "}
        <Link to="/recipes" className="text-sky-400 hover:underline">
          Back to recipes
        </Link>
      </p>
    )
  }

  const inStock = productsInStock(inventory, events, units, conversions)
  const recipe: RecipeViewData = {
    title: row.title,
    description: row.description ?? undefined,
    imageUrl: row.image_url ?? undefined,
    prepMinutes: row.prep_minutes,
    cookMinutes: row.cook_minutes,
    servings: row.servings,
    makes: makesLabel(row),
    sourceUrl: row.source_url ?? undefined,
    tags: tags.map((t) => t.name),
    notes: row.notes ?? undefined,
    ingredients: ingredients.map((i) => ({
      id: i.id,
      name: i.display_name,
      quantity: i.amount,
      unit: i.unit_label ?? undefined,
      note: i.note ?? undefined,
      section: i.section ?? undefined,
      stock: i.product_id ? (inStock.has(i.product_id) ? "in-stock" : "out") : undefined,
    })),
    steps: steps.map((s) => ({ id: s.id, text: s.text, section: s.section ?? undefined })),
  }

  return (
    <RecipeView
      // Remount when the servings change elsewhere, so the stepper starts there.
      key={`${row.id}-${row.servings}`}
      recipe={recipe}
      actions={
        <Link
          to="/recipes/$recipeId/edit"
          params={{ recipeId: row.id }}
          className="rounded-full px-3 py-2 text-sm font-semibold text-primary hover:bg-soft"
        >
          Edit
        </Link>
      }
    />
  )
}
