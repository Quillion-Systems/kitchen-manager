import { fontSizes, mobileFonts, primitives, semantics } from "@kitchen-manager/design-tokens"
import { X } from "lucide-react-native"
import { useState } from "react"
import { Pressable, StyleSheet, Text, View } from "react-native"
import { Input } from "./Input"

export type IngredientFieldRow = {
  id: string
  name: string
  qty: string
  unit: string
}

export type IngredientFieldsProps = {
  rows?: ReadonlyArray<IngredientFieldRow>
  defaultRows?: ReadonlyArray<IngredientFieldRow>
  onChange?: (rows: IngredientFieldRow[]) => void
  addLabel?: string
  testID?: string
}

// Uses the web's small-screen layout only: each row is a card with the name on
// its own line and qty / unit / remove beneath. The desktop column-header grid
// has no phone equivalent, so it's dropped.
export function IngredientFields({
  rows: controlledRows,
  defaultRows = [],
  onChange,
  addLabel = "+ Add ingredient",
  testID,
}: IngredientFieldsProps) {
  const [internalRows, setInternalRows] = useState<IngredientFieldRow[]>(() => [...defaultRows])
  const [nextId, setNextId] = useState(defaultRows.length + 1)
  const rows = controlledRows ?? internalRows

  function commit(next: IngredientFieldRow[]) {
    if (controlledRows === undefined) setInternalRows(next)
    onChange?.(next)
  }

  function updateField(id: string, field: "name" | "qty" | "unit", value: string) {
    commit(rows.map((row) => (row.id === id ? { ...row, [field]: value } : row)))
  }

  function removeRow(id: string) {
    commit(rows.filter((row) => row.id !== id))
  }

  function addRow() {
    const id = `ing-${nextId}`
    setNextId((n) => n + 1)
    commit([...rows, { id, name: "", qty: "", unit: "" }])
  }

  const countLabel = `${rows.length} ${rows.length === 1 ? "ingredient" : "ingredients"}`

  return (
    <View testID={testID} style={styles.card}>
      <Text style={styles.eyebrow}>Dynamic fields · Ingredients</Text>

      <View style={styles.rows}>
        {rows.map((row) => (
          <View key={row.id} style={styles.row}>
            <Input
              value={row.name}
              onChangeText={(text) => updateField(row.id, "name", text)}
              placeholder="Ingredient"
              accessibilityLabel="Ingredient name"
              containerStyle={styles.input}
            />
            <View style={styles.rowBottom}>
              <Input
                value={row.qty}
                onChangeText={(text) => updateField(row.id, "qty", text)}
                placeholder="0"
                accessibilityLabel="Quantity"
                keyboardType="decimal-pad"
                containerStyle={styles.inputFlex}
              />
              <Input
                value={row.unit}
                onChangeText={(text) => updateField(row.id, "unit", text)}
                placeholder="unit"
                accessibilityLabel="Unit"
                autoCapitalize="none"
                containerStyle={styles.inputFlex}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Remove ${row.name || "ingredient"}`}
                onPress={() => removeRow(row.id)}
                style={({ pressed }) => [styles.remove, pressed && styles.removePressed]}
              >
                {({ pressed }) => (
                  <X
                    size={16}
                    color={pressed ? semantics.destructive : semantics.primary}
                    strokeWidth={2}
                  />
                )}
              </Pressable>
            </View>
          </View>
        ))}
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={addRow}
        style={({ pressed }) => [styles.add, pressed && styles.addPressed]}
      >
        <Text style={styles.addLabel}>{addLabel}</Text>
      </Pressable>

      <Text style={styles.count}>{countLabel}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  add: {
    alignItems: "center",
    borderColor: primitives.forest[400],
    borderRadius: 14,
    borderStyle: "dashed",
    borderWidth: 1.5,
    height: 48,
    justifyContent: "center",
    width: "100%",
  },
  addLabel: {
    color: semantics.primary,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.sm,
  },
  addPressed: { backgroundColor: semantics.background },
  card: {
    backgroundColor: semantics.surface,
    borderColor: semantics.border,
    borderRadius: 24,
    borderWidth: 1,
    gap: 16,
    padding: 20,
    width: "100%",
  },
  count: {
    color: primitives.forest[700],
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes["2xs"],
    fontVariant: ["tabular-nums"],
    letterSpacing: 0.66,
    textTransform: "uppercase",
  },
  eyebrow: {
    color: primitives.forest[700],
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.xs,
    letterSpacing: 0.72,
    textTransform: "uppercase",
  },
  // Matches web's denser 48px / 14px-radius ingredient inputs.
  input: { borderRadius: 14, height: 48, paddingHorizontal: 12 },
  inputFlex: { borderRadius: 14, flex: 1, height: 48, minWidth: 0, paddingHorizontal: 12 },
  remove: {
    alignItems: "center",
    backgroundColor: semantics.muted,
    borderRadius: 14,
    height: 48,
    justifyContent: "center",
    width: 40,
  },
  removePressed: { backgroundColor: primitives.rust[300] },
  row: {
    // bg-background/60 → background at 60% over the surface card.
    backgroundColor: `${semantics.background}99`,
    borderColor: semantics.border,
    borderRadius: 16,
    borderWidth: 1,
    gap: 8,
    padding: 10,
  },
  rowBottom: { flexDirection: "row", gap: 8 },
  rows: { gap: 10 },
})
