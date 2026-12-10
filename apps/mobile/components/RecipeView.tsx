import { formatMinutes } from "@kitchen-manager/powersync"
import { type ReactNode, useState } from "react"
import { Image, Linking, Pressable, StyleSheet, Text, View } from "react-native"

// One recipe, read-only: the native counterpart of the web RecipeView.
// Ingredients scale with the servings stepper; ingredients and steps can sit
// under section headings, and step numbers run on across sections. A recipe
// that makes a product shows what it makes, and may have no servings.

export type RecipeViewIngredient = {
  id: string
  name: string
  quantity: number | null
  unit?: string
  note?: string
  section?: string
  stock?: "in-stock" | "out"
}

export type RecipeViewData = {
  title: string
  description?: string
  imageUrl?: string
  prepMinutes: number | null
  cookMinutes: number | null
  servings: number | null
  makes?: string
  sourceUrl?: string
  tags: string[]
  notes?: string
  ingredients: RecipeViewIngredient[]
  steps: { id: string; text: string; section?: string }[]
}

// Consecutive items with the same section, in order; `start` is the index of
// the group's first item.
function sections<T extends { section?: string }>(items: T[]) {
  const groups: { key: string; title: string; start: number; items: T[] }[] = []
  items.forEach((item, index) => {
    const title = item.section ?? ""
    const last = groups[groups.length - 1]
    if (last && last.title === title) last.items.push(item)
    else groups.push({ key: `${index}-${title}`, title, start: index, items: [item] })
  })
  return groups
}

const formatQuantity = (value: number) =>
  new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(value)

export function RecipeView({ recipe, actions }: { recipe: RecipeViewData; actions?: ReactNode }) {
  const [servings, setServings] = useState(recipe.servings ?? 1)
  const scale = recipe.servings ? servings / recipe.servings : 1
  const facts = [
    recipe.prepMinutes != null ? ["Prep", formatMinutes(recipe.prepMinutes)] : null,
    recipe.cookMinutes != null ? ["Cook", formatMinutes(recipe.cookMinutes)] : null,
    recipe.prepMinutes != null && recipe.cookMinutes != null
      ? ["Total", formatMinutes(recipe.prepMinutes + recipe.cookMinutes)]
      : null,
    recipe.makes ? ["Makes", recipe.makes] : null,
  ].filter((f): f is string[] => f !== null)

  return (
    <View style={styles.card}>
      {recipe.imageUrl ? (
        <Image
          source={{ uri: recipe.imageUrl }}
          style={styles.image}
          accessibilityIgnoresInvertColors
        />
      ) : null}
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">
          {recipe.title}
        </Text>
        {actions}
      </View>
      {recipe.description ? <Text style={styles.body}>{recipe.description}</Text> : null}
      {recipe.tags.length ? (
        <View style={styles.wrap}>
          {recipe.tags.map((tag) => (
            <View key={tag} style={styles.chip}>
              <Text style={styles.chipText}>{tag}</Text>
            </View>
          ))}
        </View>
      ) : null}

      <View style={styles.wrap}>
        {facts.map(([label, value]) => (
          <View key={label} style={styles.fact}>
            <Text style={styles.factLabel}>{label}</Text>
            <Text style={styles.factValue}>{value}</Text>
          </View>
        ))}
        {recipe.servings != null ? (
          <View style={[styles.fact, styles.serves]}>
            <View>
              <Text style={styles.factLabel}>Serves</Text>
              <Text style={styles.factValue}>{servings}</Text>
            </View>
            <Pressable
              onPress={() => setServings(Math.max(1, servings - 1))}
              accessibilityRole="button"
              accessibilityLabel="Fewer servings"
              hitSlop={8}
              style={styles.stepperButton}
            >
              <Text style={styles.stepperText}>−</Text>
            </Pressable>
            <Pressable
              onPress={() => setServings(Math.min(99, servings + 1))}
              accessibilityRole="button"
              accessibilityLabel="More servings"
              hitSlop={8}
              style={styles.stepperButton}
            >
              <Text style={styles.stepperText}>+</Text>
            </Pressable>
          </View>
        ) : null}
      </View>

      <Text style={styles.heading} accessibilityRole="header">
        Ingredients
      </Text>
      {recipe.ingredients.length === 0 ? (
        <Text style={styles.hint}>No ingredients listed.</Text>
      ) : (
        sections(recipe.ingredients).map((group) => (
          <View key={group.key} style={styles.group}>
            {group.title ? <Text style={styles.section}>{group.title}</Text> : null}
            {group.items.map((i) => {
              const amount =
                i.quantity != null
                  ? `${formatQuantity(i.quantity * scale)}${i.unit ? ` ${i.unit}` : ""}`
                  : (i.unit ?? null)
              return (
                <View key={i.id} style={styles.ingredient}>
                  <View style={styles.ingredientMain}>
                    <Text style={styles.body}>
                      <Text style={styles.bold}>{i.name}</Text>
                      {i.note ? <Text style={styles.muted}>, {i.note}</Text> : null}
                    </Text>
                    {i.stock ? (
                      <Text style={i.stock === "in-stock" ? styles.inStock : styles.out}>
                        {i.stock === "in-stock" ? "In stock" : "Out"}
                      </Text>
                    ) : null}
                  </View>
                  {amount ? <Text style={styles.body}>{amount}</Text> : null}
                </View>
              )
            })}
          </View>
        ))
      )}

      <Text style={styles.heading} accessibilityRole="header">
        Method
      </Text>
      {recipe.steps.length === 0 ? (
        <Text style={styles.hint}>No steps yet.</Text>
      ) : (
        sections(recipe.steps).map((group) => (
          <View key={group.key} style={styles.group}>
            {group.title ? <Text style={styles.section}>{group.title}</Text> : null}
            {group.items.map((step, index) => (
              <View key={step.id} style={styles.step}>
                <Text style={styles.stepNumber}>{group.start + index + 1}</Text>
                <Text style={[styles.body, styles.stepText]}>{step.text}</Text>
              </View>
            ))}
          </View>
        ))
      )}

      {recipe.notes ? <Text style={styles.notes}>Notes: {recipe.notes}</Text> : null}
      {recipe.sourceUrl ? (
        <Pressable
          onPress={() => recipe.sourceUrl && Linking.openURL(recipe.sourceUrl)}
          accessibilityRole="link"
        >
          <Text style={styles.link}>Source: {recipe.sourceUrl}</Text>
        </Pressable>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#171717",
    borderColor: "#262626",
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
    padding: 16,
  },
  image: { aspectRatio: 16 / 9, borderRadius: 10, width: "100%" },
  header: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
  },
  title: { color: "#e5e5e5", flexShrink: 1, fontSize: 22, fontWeight: "700" },
  body: { color: "#e5e5e5", fontSize: 15, lineHeight: 21 },
  bold: { fontWeight: "600" },
  muted: { color: "#a3a3a3" },
  hint: { color: "#737373", fontSize: 14 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    borderColor: "#404040",
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  chipText: { color: "#d4d4d4", fontSize: 12 },
  fact: {
    backgroundColor: "#0a0a0a",
    borderRadius: 10,
    gap: 2,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  factLabel: { color: "#737373", fontSize: 11, letterSpacing: 1, textTransform: "uppercase" },
  factValue: { color: "#e5e5e5", fontSize: 15, fontWeight: "600" },
  serves: { alignItems: "center", flexDirection: "row", gap: 12 },
  stepperButton: {
    alignItems: "center",
    borderColor: "#404040",
    borderRadius: 999,
    borderWidth: 1,
    height: 32,
    justifyContent: "center",
    width: 32,
  },
  stepperText: { color: "#e5e5e5", fontSize: 18 },
  heading: { color: "#e5e5e5", fontSize: 17, fontWeight: "700", marginTop: 8 },
  group: { gap: 6 },
  section: {
    color: "#a3a3a3",
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  ingredient: {
    borderBottomColor: "#262626",
    borderBottomWidth: 1,
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
    paddingVertical: 8,
  },
  ingredientMain: { flexShrink: 1, gap: 4 },
  inStock: { color: "#a3e635", fontSize: 12 },
  out: { color: "#f87171", fontSize: 12 },
  step: { flexDirection: "row", gap: 12 },
  stepNumber: {
    backgroundColor: "#0ea5e9",
    borderRadius: 999,
    color: "#0a0a0a",
    fontSize: 13,
    fontWeight: "700",
    height: 26,
    lineHeight: 26,
    overflow: "hidden",
    textAlign: "center",
    width: 26,
  },
  stepText: { flex: 1 },
  notes: { color: "#a3a3a3", fontSize: 14 },
  link: { color: "#38bdf8", fontSize: 14 },
})
