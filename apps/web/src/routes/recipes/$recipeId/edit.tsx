import {
  type IngredientRow,
  RECIPE_INGREDIENTS_QUERY,
  RECIPE_QUERY,
  RECIPE_STEPS_QUERY,
  RECIPE_TAG_NAMES_QUERY,
  type RecipeForm,
  type RecipeRow,
  type StepRow,
  toRecipeForm,
} from "@kitchen-manager/powersync"
import { usePowerSync } from "@powersync/react"
import { createFileRoute, Link } from "@tanstack/react-router"
import { useEffect, useState } from "react"
import { RecipeEditor } from "#/components/recipe-editor"
import { SignedInPage } from "#/components/signed-in-page"

export const Route = createFileRoute("/recipes/$recipeId/edit")({ component: EditRecipe })

function EditRecipe() {
  const { recipeId } = Route.useParams()
  return (
    <SignedInPage
      title="Edit recipe"
      back={{ to: `/recipes/${recipeId}`, label: "Recipe" }}
      signedOutText="to edit this recipe."
    >
      <LoadRecipe id={recipeId} />
    </SignedInPage>
  )
}

// Reads the recipe once, not live: the form shouldn't change under the user's
// fingers when another device syncs.
function LoadRecipe({ id }: { id: string }) {
  const db = usePowerSync()
  const [initial, setInitial] = useState<RecipeForm | null | undefined>(undefined)
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const row = await db.getOptional<RecipeRow>(RECIPE_QUERY, [id])
      const form = row
        ? toRecipeForm(
            row,
            await db.getAll<IngredientRow>(RECIPE_INGREDIENTS_QUERY, [id]),
            await db.getAll<StepRow>(RECIPE_STEPS_QUERY, [id]),
            (await db.getAll<{ name: string }>(RECIPE_TAG_NAMES_QUERY, [id])).map((t) => t.name),
          )
        : null
      if (!cancelled) setInitial(form)
    })()
    return () => {
      cancelled = true
    }
  }, [db, id])

  if (initial === undefined) return <p className="text-sm text-neutral-500">Loading…</p>
  if (initial === null) {
    return (
      <p className="text-sm text-neutral-400">
        This recipe was deleted.{" "}
        <Link to="/recipes" className="text-sky-400 hover:underline">
          Back to recipes
        </Link>
      </p>
    )
  }
  return <RecipeEditor recipeId={id} initial={initial} isNew={false} />
}
