import { toRecipeForm } from "@kitchen-manager/powersync"
import { createFileRoute } from "@tanstack/react-router"
import { useState } from "react"
import { RecipeEditor } from "#/components/recipe-editor"
import { SignedInPage } from "#/components/signed-in-page"

export const Route = createFileRoute("/recipes/new")({ component: NewRecipe })

function NewRecipe() {
  // Minted up front so the editor can go straight to the new recipe's page.
  const [id] = useState(() => crypto.randomUUID())
  const [initial] = useState(() => toRecipeForm())
  return (
    <SignedInPage
      title="New recipe"
      back={{ to: "/recipes", label: "Recipes" }}
      signedOutText="to add a recipe."
    >
      <RecipeEditor recipeId={id} initial={initial} isNew />
    </SignedInPage>
  )
}
