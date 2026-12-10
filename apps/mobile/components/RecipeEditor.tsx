import {
  deleteRecipe,
  emptyIngredient,
  emptyStep,
  fromSectionRows,
  type IngredientForm,
  moveItem,
  PRODUCTS_QUERY,
  type ProductRow,
  RECIPE_LIMITS,
  RECIPE_TAGS_QUERY,
  type RecipeForm,
  type SectionRow,
  sameRecipeForm,
  saveRecipe,
  type TagRow,
  toSectionRows,
  UNITS_QUERY,
  type UnitOption,
} from "@kitchen-manager/powersync"
import { usePowerSync, useQuery as usePowerSyncQuery } from "@powersync/react"
import { useNavigation, useRouter } from "expo-router"
import { type ReactNode, useEffect, useRef, useState } from "react"
import { Alert, Pressable, StyleSheet, Switch, Text, TextInput, View } from "react-native"
import { Select } from "./Select"
import { TagInput } from "./Tags"

// The add / edit recipe screen body, the native counterpart of the web editor:
// details, what it makes, tags, ingredients and steps (with heading rows for
// sections and up/down reordering). Saves the whole form in one go.

type NamedUnit = { id: string; name: string; product_id: string }
const NAMED_UNITS_ALL_QUERY =
  "SELECT id, name, product_id FROM unit WHERE product_id IS NOT NULL ORDER BY lower(name)"

type Keyed<T> = { key: number; row: T }
let nextKey = 0
const keyed = <T,>(row: T): Keyed<T> => ({ key: nextKey++, row })

type IngredientLine = IngredientForm & { otherUnit?: boolean }

const OTHER = "__other"
const NONE = "__none"

export function RecipeEditor({
  recipeId,
  initial,
  isNew,
}: {
  recipeId: string
  initial: RecipeForm
  isNew: boolean
}) {
  const db = usePowerSync()
  const router = useRouter()
  const navigation = useNavigation()
  const [form, setForm] = useState(initial)
  const [ingredients, setIngredients] = useState(() =>
    toSectionRows<IngredientLine>(
      initial.ingredients.length ? initial.ingredients : [emptyIngredient()],
    ).map(keyed),
  )
  const [steps, setSteps] = useState(() =>
    toSectionRows(initial.steps.length ? initial.steps : [emptyStep()]).map(keyed),
  )
  const [error, setError] = useState<string | null>(null)

  const { data: products } = usePowerSyncQuery<ProductRow>(PRODUCTS_QUERY)
  const { data: units } = usePowerSyncQuery<UnitOption>(UNITS_QUERY)
  const { data: namedUnits } = usePowerSyncQuery<NamedUnit>(NAMED_UNITS_ALL_QUERY)
  const { data: allTags } = usePowerSyncQuery<TagRow>(RECIPE_TAGS_QUERY)

  const current = (): RecipeForm => ({
    ...form,
    ingredients: fromSectionRows(ingredients.map((k) => k.row)).map(
      ({ otherUnit: _, ...line }) => line,
    ),
    steps: fromSectionRows(steps.map((k) => k.row)),
  })
  const leaving = useRef(false)
  const dirty = !sameRecipeForm(current(), initial)
  const dirtyRef = useRef(dirty)
  dirtyRef.current = dirty

  // Leaving with unsaved changes (back button, swipe, a link) asks first.
  useEffect(
    () =>
      navigation.addListener("beforeRemove", (event) => {
        if (leaving.current || !dirtyRef.current) return
        event.preventDefault()
        Alert.alert("Discard changes?", undefined, [
          { text: "Keep editing", style: "cancel" },
          {
            text: "Discard",
            style: "destructive",
            onPress: () => {
              leaving.current = true
              navigation.dispatch(event.data.action)
            },
          },
        ])
      }),
    [navigation],
  )

  const set = (changes: Partial<RecipeForm>) => {
    setForm({ ...form, ...changes })
    setError(null)
  }

  async function save() {
    const problem = await saveRecipe(db, current(), { id: recipeId, isNew })
    setError(problem)
    if (problem) return
    leaving.current = true
    // A new recipe replaces the editor with its page; an edit returns to it.
    if (isNew) router.replace(`/recipes/${recipeId}`)
    else router.back()
  }

  function confirmDelete() {
    Alert.alert("Delete this recipe?", "This can't be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await deleteRecipe(db, recipeId)
          leaving.current = true
          router.dismissTo("/recipes")
        },
      },
    ])
  }

  const unitsFor = (productId: string | null) =>
    namedUnits.filter((u) => productId && u.product_id === productId)

  return (
    <View style={styles.form}>
      <Field label="Title">
        <TextInput
          style={styles.input}
          value={form.title}
          maxLength={RECIPE_LIMITS.title}
          onChangeText={(title) => set({ title })}
          accessibilityLabel="Title"
          placeholderTextColor="#525252"
        />
      </Field>
      <Field label="Description">
        <TextInput
          style={[styles.input, styles.multiline]}
          value={form.description}
          maxLength={RECIPE_LIMITS.description}
          onChangeText={(description) => set({ description })}
          multiline
          accessibilityLabel="Description"
        />
      </Field>
      <View style={styles.row}>
        <Field label="Servings" style={styles.third}>
          <TextInput
            style={styles.input}
            value={form.servings}
            onChangeText={(servings) => set({ servings })}
            keyboardType="number-pad"
            placeholder={form.yieldsProductId ? "Optional" : ""}
            placeholderTextColor="#525252"
            accessibilityLabel="Servings"
          />
        </Field>
        <Field label="Prep (min)" style={styles.third}>
          <TextInput
            style={styles.input}
            value={form.prepMinutes}
            onChangeText={(prepMinutes) => set({ prepMinutes })}
            keyboardType="number-pad"
            accessibilityLabel="Prep time in minutes"
          />
        </Field>
        <Field label="Cook (min)" style={styles.third}>
          <TextInput
            style={styles.input}
            value={form.cookMinutes}
            onChangeText={(cookMinutes) => set({ cookMinutes })}
            keyboardType="number-pad"
            accessibilityLabel="Cook time in minutes"
          />
        </Field>
      </View>
      <TagInput
        value={form.tags}
        onChange={(tags) => set({ tags })}
        suggestions={allTags.map((t) => t.name)}
        placeholder="Add a tag, e.g. Dinner"
      />

      <View style={styles.switchRow}>
        <Text style={styles.text}>This recipe makes a product</Text>
        <Switch
          value={form.yieldsProductId !== null}
          onValueChange={(on) =>
            set(
              on
                ? { yieldsProductId: products[0]?.id ?? "" }
                : { yieldsProductId: null, yieldAmount: "", yieldUnitId: null },
            )
          }
          accessibilityLabel="This recipe makes a product"
        />
      </View>
      {form.yieldsProductId !== null ? (
        products.length === 0 ? (
          <Text style={styles.hint}>
            Add the product on the Products screen first, then pick it here.
          </Text>
        ) : (
          <View style={styles.box}>
            <Field label="Product">
              <Select
                value={form.yieldsProductId || null}
                onValueChange={(yieldsProductId) => set({ yieldsProductId, yieldUnitId: null })}
                options={products.map((p) => ({ value: p.id, label: p.name }))}
              />
            </Field>
            <View style={styles.row}>
              <Field label="Amount" style={styles.half}>
                <TextInput
                  style={styles.input}
                  value={form.yieldAmount}
                  onChangeText={(yieldAmount) => set({ yieldAmount })}
                  keyboardType="decimal-pad"
                  placeholder="Optional"
                  placeholderTextColor="#525252"
                  accessibilityLabel="How much it makes"
                />
              </Field>
              <Field label="Unit" style={styles.half}>
                <Select
                  value={form.yieldUnitId ?? NONE}
                  onValueChange={(v) => set({ yieldUnitId: v === NONE ? null : v })}
                  options={unitOptions(units, unitsFor(form.yieldsProductId), false)}
                />
              </Field>
            </View>
          </View>
        )
      ) : null}

      <ListEditor
        title="Ingredients"
        addLabel="ingredient"
        rows={ingredients}
        onChange={(rows) => {
          setIngredients(rows)
          setError(null)
        }}
        newLine={emptyIngredient}
        lineLabel={(line) => line.name || "ingredient"}
        renderLine={(line, update, n) => (
          <IngredientFields
            line={line}
            n={n}
            update={update}
            products={products}
            units={units}
            productUnits={unitsFor(line.productId)}
          />
        )}
      />
      <ListEditor
        title="Steps"
        addLabel="step"
        rows={steps}
        onChange={(rows) => {
          setSteps(rows)
          setError(null)
        }}
        newLine={emptyStep}
        lineLabel={(_, n) => `step ${n}`}
        renderLine={(step, update, n) => (
          <Field label={`Step ${n}`}>
            <TextInput
              style={[styles.input, styles.multiline]}
              value={step.text}
              maxLength={RECIPE_LIMITS.stepText}
              onChangeText={(text) => update({ text })}
              multiline
              accessibilityLabel={`Step ${n}`}
            />
          </Field>
        )}
      />

      <Field label="Notes">
        <TextInput
          style={[styles.input, styles.multiline]}
          value={form.notes}
          maxLength={RECIPE_LIMITS.notes}
          onChangeText={(notes) => set({ notes })}
          multiline
          accessibilityLabel="Notes"
        />
      </Field>
      <Field label="Image link">
        <TextInput
          style={styles.input}
          value={form.imageUrl}
          onChangeText={(imageUrl) => set({ imageUrl })}
          keyboardType="url"
          autoCapitalize="none"
          placeholder="https://…"
          placeholderTextColor="#525252"
          accessibilityLabel="Image link"
        />
      </Field>
      <Field label="Source link">
        <TextInput
          style={styles.input}
          value={form.sourceUrl}
          onChangeText={(sourceUrl) => set({ sourceUrl })}
          keyboardType="url"
          autoCapitalize="none"
          placeholder="Where the recipe came from"
          placeholderTextColor="#525252"
          accessibilityLabel="Source link"
        />
      </Field>

      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Pressable
        onPress={save}
        accessibilityRole="button"
        style={({ pressed }) => [styles.primary, pressed && styles.dim]}
      >
        <Text style={styles.primaryText}>{isNew ? "Add recipe" : "Save"}</Text>
      </Pressable>
      {isNew ? null : (
        <Pressable onPress={confirmDelete} accessibilityRole="button" style={styles.deleteButton}>
          <Text style={styles.deleteText}>Delete recipe</Text>
        </Pressable>
      )}
    </View>
  )
}

function Field({ label, children, style }: { label: string; children: ReactNode; style?: object }) {
  return (
    <View style={[styles.field, style]}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  )
}

function unitOptions(units: UnitOption[], productUnits: NamedUnit[], withOther: boolean) {
  return [
    { value: NONE, label: "None" },
    ...productUnits.map((u) => ({ value: u.id, label: u.name, note: "This product's unit" })),
    ...units.map((u) => ({ value: u.id, label: u.abbreviation, note: u.name })),
    ...(withOther ? [{ value: OTHER, label: "Other…", note: "Type a unit, e.g. pinch" }] : []),
  ]
}

function IngredientFields({
  line,
  n,
  update,
  products,
  units,
  productUnits,
}: {
  line: IngredientLine
  n: number
  update: (changes: Partial<IngredientLine>) => void
  products: ProductRow[]
  units: UnitOption[]
  productUnits: NamedUnit[]
}) {
  const otherUnit = line.otherUnit || Boolean(line.unitText)
  const query = line.name.trim().toLowerCase()
  // Products matching what's typed, to tap; an exact name links by itself.
  const matches =
    query && !line.productId
      ? products.filter((p) => p.name.toLowerCase().includes(query)).slice(0, 5)
      : []
  function setName(text: string, picked?: ProductRow) {
    const match = picked ?? products.find((p) => p.name.toLowerCase() === text.trim().toLowerCase())
    const productId = match?.id ?? null
    const ownUnit = productUnits.some((u) => u.id === line.unitId)
    update({
      name: picked ? picked.name : text,
      productId,
      unitId: ownUnit && productId !== line.productId ? null : line.unitId,
    })
  }
  return (
    <View style={styles.field}>
      <Text style={styles.label}>Ingredient {n}</Text>
      <TextInput
        style={styles.input}
        value={line.name}
        maxLength={RECIPE_LIMITS.ingredientName}
        onChangeText={(text) => setName(text)}
        placeholder="A product, or e.g. Water"
        placeholderTextColor="#525252"
        accessibilityLabel={`Ingredient ${n}`}
      />
      {matches.length ? (
        <View style={styles.wrap}>
          {matches.map((p) => (
            <Pressable
              key={p.id}
              onPress={() => setName(p.name, p)}
              accessibilityRole="button"
              accessibilityLabel={`Use product ${p.name}`}
              style={styles.suggestion}
            >
              <Text style={styles.suggestionText}>{p.name}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      <Text style={styles.hint}>
        {line.productId ? "Tracked in your products" : line.name.trim() ? "Not tracked" : ""}
      </Text>
      <View style={styles.row}>
        <Field label="Amount" style={styles.half}>
          <TextInput
            style={styles.input}
            value={line.amount}
            onChangeText={(amount) => update({ amount })}
            keyboardType="numbers-and-punctuation"
            placeholder="e.g. 1/2"
            placeholderTextColor="#525252"
            accessibilityLabel={`Ingredient ${n}'s amount`}
          />
        </Field>
        <Field label="Unit" style={styles.half}>
          <Select
            value={otherUnit ? OTHER : (line.unitId ?? NONE)}
            onValueChange={(v) =>
              v === OTHER
                ? update({ unitId: null, otherUnit: true })
                : update({ unitId: v === NONE ? null : v, unitText: "", otherUnit: false })
            }
            options={unitOptions(units, productUnits, true)}
          />
        </Field>
      </View>
      {otherUnit ? (
        <TextInput
          style={styles.input}
          value={line.unitText}
          maxLength={RECIPE_LIMITS.unitText}
          onChangeText={(unitText) => update({ unitText })}
          placeholder="Unit, e.g. pinch"
          placeholderTextColor="#525252"
          accessibilityLabel={`Ingredient ${n}'s unit`}
        />
      ) : null}
      <TextInput
        style={styles.input}
        value={line.note}
        maxLength={RECIPE_LIMITS.ingredientNote}
        onChangeText={(note) => update({ note })}
        placeholder="Note, e.g. finely chopped"
        placeholderTextColor="#525252"
        accessibilityLabel={`Ingredient ${n}'s note`}
      />
    </View>
  )
}

function ListEditor<L extends { section: string }>({
  title,
  addLabel,
  rows,
  onChange,
  newLine,
  renderLine,
  lineLabel,
}: {
  title: string
  addLabel: string
  rows: Keyed<SectionRow<L>>[]
  onChange: (rows: Keyed<SectionRow<L>>[]) => void
  newLine: () => L
  renderLine: (line: L, update: (changes: Partial<L>) => void, n: number) => ReactNode
  lineLabel: (line: L, n: number) => string
}) {
  const replace = (index: number, row: SectionRow<L>) =>
    onChange(rows.map((k, i) => (i === index ? { ...k, row } : k)))
  let n = 0
  return (
    <View style={styles.field}>
      <Text style={styles.heading} accessibilityRole="header">
        {title}
      </Text>
      {rows.map((k, index) => {
        const row = k.row
        const lineNumber = row.type === "line" ? ++n : n
        const what =
          row.type === "heading" ? `heading ${row.text}`.trim() : lineLabel(row.line, lineNumber)
        return (
          <View key={k.key} style={[styles.box, row.type === "heading" && styles.headingBox]}>
            {row.type === "heading" ? (
              <Field label="Heading">
                <TextInput
                  style={[styles.input, styles.bold]}
                  value={row.text}
                  maxLength={RECIPE_LIMITS.section}
                  onChangeText={(text) => replace(index, { type: "heading", text })}
                  placeholder="e.g. For the sauce"
                  placeholderTextColor="#525252"
                  accessibilityLabel="Heading"
                />
              </Field>
            ) : (
              renderLine(
                row.line,
                (changes) => replace(index, { type: "line", line: { ...row.line, ...changes } }),
                lineNumber,
              )
            )}
            <View style={styles.rowActions}>
              <Pressable
                disabled={index === 0}
                onPress={() => onChange(moveItem(rows, index, -1))}
                accessibilityRole="button"
                accessibilityLabel={`Move ${what} up`}
                hitSlop={8}
              >
                <Text style={[styles.action, index === 0 && styles.faint]}>↑ Up</Text>
              </Pressable>
              <Pressable
                disabled={index === rows.length - 1}
                onPress={() => onChange(moveItem(rows, index, 1))}
                accessibilityRole="button"
                accessibilityLabel={`Move ${what} down`}
                hitSlop={8}
              >
                <Text style={[styles.action, index === rows.length - 1 && styles.faint]}>
                  ↓ Down
                </Text>
              </Pressable>
              <Pressable
                onPress={() => onChange(rows.filter((_, i) => i !== index))}
                accessibilityRole="button"
                accessibilityLabel={`Remove ${what}`}
                hitSlop={8}
              >
                <Text style={styles.remove}>✕ Remove</Text>
              </Pressable>
            </View>
          </View>
        )
      })}
      <View style={styles.rowActions}>
        <Pressable
          onPress={() => onChange([...rows, keyed({ type: "line", line: newLine() })])}
          accessibilityRole="button"
        >
          <Text style={styles.add}>+ Add {addLabel}</Text>
        </Pressable>
        <Pressable
          onPress={() => onChange([...rows, keyed({ type: "heading", text: "" })])}
          accessibilityRole="button"
          accessibilityLabel={`Add heading to ${title.toLowerCase()}`}
        >
          <Text style={styles.add}>+ Add heading</Text>
        </Pressable>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  form: { gap: 16 },
  field: { gap: 6 },
  label: { color: "#a3a3a3", fontSize: 12 },
  heading: { color: "#e5e5e5", fontSize: 18, fontWeight: "600", marginTop: 8 },
  text: { color: "#e5e5e5", fontSize: 15 },
  hint: { color: "#737373", fontSize: 12 },
  input: {
    backgroundColor: "#171717",
    borderColor: "#404040",
    borderRadius: 8,
    borderWidth: 1,
    color: "#e5e5e5",
    fontSize: 15,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  multiline: { minHeight: 64, textAlignVertical: "top" },
  bold: { fontWeight: "600" },
  row: { flexDirection: "row", gap: 8 },
  third: { flex: 1 },
  half: { flex: 1 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  suggestion: {
    borderColor: "#0ea5e9",
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  suggestionText: { color: "#7dd3fc", fontSize: 13 },
  switchRow: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
  box: {
    backgroundColor: "#0f0f0f",
    borderColor: "#262626",
    borderRadius: 10,
    borderWidth: 1,
    gap: 10,
    padding: 12,
  },
  headingBox: { backgroundColor: "#171717", borderColor: "#404040" },
  rowActions: { flexDirection: "row", flexWrap: "wrap", gap: 18 },
  action: { color: "#a3a3a3", fontSize: 13 },
  faint: { opacity: 0.3 },
  remove: { color: "#737373", fontSize: 13 },
  add: { color: "#38bdf8", fontSize: 14 },
  error: { color: "#f87171", fontSize: 14 },
  primary: {
    alignItems: "center",
    backgroundColor: "#0ea5e9",
    borderRadius: 8,
    paddingVertical: 12,
  },
  primaryText: { color: "#0a0a0a", fontSize: 16, fontWeight: "600" },
  dim: { opacity: 0.6 },
  deleteButton: { alignItems: "center", paddingVertical: 8 },
  deleteText: { color: "#f87171", fontSize: 14 },
})
