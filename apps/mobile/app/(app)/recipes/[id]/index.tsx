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
import { Link, useLocalSearchParams } from "expo-router"
import { ScrollView, StyleSheet, Text } from "react-native"
import { RecipeView } from "../../../../components/RecipeView"

// "2 jar Bolognese", or just "Bolognese" with no amount.
function makesLabel(row: RecipeRow): string | undefined {
  if (!row.yields_name) return undefined
  const amount = row.yield_amount != null ? `${row.yield_amount} ${row.yield_unit_name ?? ""}` : ""
  return `${amount.trim()} ${row.yields_name}`.trim()
}

// One recipe, live: edits here or synced from another device show straight away.
export default function RecipeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { data: rows, isLoading } = usePowerSyncQuery<RecipeRow>(RECIPE_QUERY, [id])
  const { data: ingredients } = usePowerSyncQuery<IngredientRow>(RECIPE_INGREDIENTS_QUERY, [id])
  const { data: steps } = usePowerSyncQuery<StepRow>(RECIPE_STEPS_QUERY, [id])
  const { data: tags } = usePowerSyncQuery<{ name: string }>(RECIPE_TAG_NAMES_QUERY, [id])
  // For the In stock / Out labels: what's left of each product.
  const { data: inventory } = usePowerSyncQuery<InventoryListRow>(INVENTORY_LIST_QUERY)
  const { data: events } = usePowerSyncQuery<AmountEvent>(AMOUNT_EVENTS_QUERY)
  const { data: units } = usePowerSyncQuery<GraphUnit>(GRAPH_UNITS_QUERY)
  const { data: conversions } = usePowerSyncQuery<GraphConversion>(GRAPH_CONVERSIONS_QUERY)
  const row = rows[0]
  const inStock = productsInStock(inventory, events, units, conversions)

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.scroll}>
      <Link href="/recipes" style={styles.back}>
        ← Recipes
      </Link>
      {isLoading ? (
        <Text style={styles.hint}>Loading…</Text>
      ) : !row ? (
        <Text style={styles.hint}>This recipe was deleted.</Text>
      ) : (
        <RecipeView
          key={`${row.id}-${row.servings}`}
          recipe={{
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
          }}
          actions={
            <Link href={`/recipes/${row.id}/edit`} style={styles.edit}>
              Edit
            </Link>
          }
        />
      )}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  root: { backgroundColor: "#0a0a0a", flex: 1 },
  scroll: { gap: 16, padding: 24, paddingTop: 72 },
  back: { color: "#737373", fontSize: 12, letterSpacing: 2, textTransform: "uppercase" },
  hint: { color: "#737373", fontSize: 14 },
  edit: { color: "#38bdf8", fontSize: 15 },
})
