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
import { useLocalSearchParams, useRouter } from "expo-router"
import { useEffect, useState } from "react"
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text } from "react-native"
import { RecipeEditor } from "../../../../components/RecipeEditor"

export default function EditRecipe() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const db = usePowerSync()
  const router = useRouter()
  // Read once, not live: the form shouldn't change under the user's fingers
  // when another device syncs.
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

  return (
    <KeyboardAvoidingView style={styles.root} behavior="padding">
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Pressable onPress={() => router.back()} accessibilityRole="button">
          <Text style={styles.back}>← Recipe</Text>
        </Pressable>
        <Text style={styles.title}>Edit recipe</Text>
        {initial === undefined ? (
          <Text style={styles.hint}>Loading…</Text>
        ) : initial === null ? (
          <Text style={styles.hint}>This recipe was deleted.</Text>
        ) : (
          <RecipeEditor recipeId={id} initial={initial} isNew={false} />
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  root: { backgroundColor: "#0a0a0a", flex: 1 },
  scroll: { gap: 16, padding: 24, paddingTop: 72 },
  back: { color: "#737373", fontSize: 12, letterSpacing: 2, textTransform: "uppercase" },
  title: { color: "#e5e5e5", fontSize: 24, fontWeight: "600", marginTop: 4 },
  hint: { color: "#737373", fontSize: 14 },
})
