import { toRecipeForm } from "@kitchen-manager/powersync"
import { createFileRoute } from "@tanstack/react-router"
import { useState } from "react"
import { Page } from "#/components/page"
import { RecipeEditor } from "#/components/recipe-editor"

export const Route = createFileRoute("/_app/recipes/new")({ component: NewRecipe })

function NewRecipe() {
  // Minted up front so the editor can go straight to the new recipe's page.
  const [id] = useState(() => crypto.randomUUID())
  const [initial] = useState(() => toRecipeForm())
  return (
    <Page title="New recipe" back={{ to: "/recipes", label: "Recipes" }}>
      <RecipeEditor recipeId={id} initial={initial} isNew />
    </Page>
  )
}
