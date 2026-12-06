import { NUTRITION_FIELDS, type ProductForm } from "@kitchen-manager/powersync"
import { useState } from "react"
import { Pressable, StyleSheet, Switch, Text, TextInput, View } from "react-native"

const BASES = ["g", "ml"] as const

// The non-food toggle, default shelf life, and nutrition facts, shared by the add form and the edit
// modal. Nutrition is hidden for non-food items.
export function ProductDetailsFields({
  form,
  onChange,
  nutritionOpen = false,
}: {
  form: ProductForm
  onChange: (form: ProductForm) => void
  nutritionOpen?: boolean
}) {
  const [open, setOpen] = useState(nutritionOpen)

  const amountField = (column: keyof ProductForm["amounts"], label: string) => (
    <View key={column} style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={styles.input}
        value={form.amounts[column]}
        onChangeText={(value) =>
          onChange({ ...form, amounts: { ...form.amounts, [column]: value } })
        }
        keyboardType="decimal-pad"
        accessibilityLabel={label}
      />
    </View>
  )

  return (
    <View style={styles.container}>
      <View style={styles.toggleRow}>
        <Text style={styles.text}>Non-food item</Text>
        <Switch
          value={form.isNonFood}
          onValueChange={(isNonFood) => onChange({ ...form, isNonFood })}
          trackColor={{ true: "#0ea5e9" }}
          accessibilityLabel="Non-food item"
        />
      </View>

      <View style={styles.grid}>
        <View style={styles.field}>
          <Text style={styles.label}>Lasts (days, optional)</Text>
          <TextInput
            style={styles.input}
            value={form.shelfLifeDays}
            onChangeText={(shelfLifeDays) => onChange({ ...form, shelfLifeDays })}
            keyboardType="number-pad"
            placeholder="e.g. 21"
            placeholderTextColor="#525252"
            accessibilityLabel="Lasts (days)"
          />
        </View>
        <View style={styles.field}>
          <Text style={styles.label}>Lasts once opened (days)</Text>
          <TextInput
            style={styles.input}
            value={form.openedShelfLifeDays}
            onChangeText={(openedShelfLifeDays) => onChange({ ...form, openedShelfLifeDays })}
            keyboardType="number-pad"
            placeholder="e.g. 7"
            placeholderTextColor="#525252"
            accessibilityLabel="Lasts once opened (days)"
          />
        </View>
      </View>

      {form.isNonFood ? null : (
        <>
          <Pressable
            onPress={() => setOpen(!open)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityState={{ expanded: open }}
          >
            <Text style={styles.text}>{open ? "▾" : "▸"} Nutrition facts (optional)</Text>
          </Pressable>
          {open ? (
            <View style={styles.grid}>
              <View style={styles.field}>
                <Text style={styles.label}>Amounts are per</Text>
                <View style={styles.bases}>
                  {BASES.map((basis) => (
                    <Pressable
                      key={basis}
                      onPress={() => onChange({ ...form, basis })}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: form.basis === basis }}
                      style={[styles.basis, form.basis === basis && styles.basisSelected]}
                    >
                      <Text style={styles.text}>100 {basis}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
              {amountField("serving_size", `Serving size${form.basis ? ` (${form.basis})` : ""}`)}
              {NUTRITION_FIELDS.map(({ column, label, unit }) =>
                amountField(column, `${label} (${unit})`),
              )}
            </View>
          ) : null}
        </>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  toggleRow: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
  text: { color: "#d4d4d4", fontSize: 14 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  field: { flexBasis: "45%", flexGrow: 1, gap: 4 },
  label: { color: "#a3a3a3", fontSize: 12 },
  input: {
    backgroundColor: "#0a0a0a",
    borderColor: "#404040",
    borderRadius: 8,
    borderWidth: 1,
    color: "#e5e5e5",
    fontSize: 15,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  bases: { flexDirection: "row", gap: 6 },
  basis: {
    alignItems: "center",
    borderColor: "#404040",
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    paddingVertical: 10,
  },
  basisSelected: { borderColor: "#0ea5e9" },
})
