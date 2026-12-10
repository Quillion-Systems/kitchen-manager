import { toRecipeForm } from "@kitchen-manager/powersync"
import { randomUUID } from "expo-crypto"
import { useRouter } from "expo-router"
import { useState } from "react"
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text } from "react-native"
import { RecipeEditor } from "../../../components/RecipeEditor"

export default function NewRecipe() {
  const router = useRouter()
  // Minted up front so saving can go straight to the new recipe.
  const [id] = useState(() => randomUUID())
  const [initial] = useState(() => toRecipeForm())
  return (
    <KeyboardAvoidingView style={styles.root} behavior="padding">
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Pressable onPress={() => router.back()} accessibilityRole="button">
          <Text style={styles.back}>← Recipes</Text>
        </Pressable>
        <Text style={styles.title}>New recipe</Text>
        <RecipeEditor recipeId={id} initial={initial} isNew />
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  root: { backgroundColor: "#0a0a0a", flex: 1 },
  scroll: { gap: 16, padding: 24, paddingTop: 72 },
  back: { color: "#737373", fontSize: 12, letterSpacing: 2, textTransform: "uppercase" },
  title: { color: "#e5e5e5", fontSize: 24, fontWeight: "600", marginTop: 4 },
})
