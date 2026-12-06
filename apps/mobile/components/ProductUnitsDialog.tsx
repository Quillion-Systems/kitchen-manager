import { fontSizes, mobileFonts, semantics } from "@kitchen-manager/design-tokens"
import {
  addNamedUnit,
  CONVERSIONS_QUERY,
  type ConversionRow,
  deleteConversion,
  deleteNamedUnit,
  NAMED_UNITS_QUERY,
  PRODUCT_BRAND_QUERY,
  saveBrand,
  saveConversion,
  UNITS_QUERY,
  type UnitOption,
} from "@kitchen-manager/powersync"
import { usePowerSync, useQuery } from "@powersync/react"
import { randomUUID } from "expo-crypto"
import { useState } from "react"
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native"
import { Button } from "./Button"
import { Field } from "./Field"
import { Select } from "./Select"

// A product's brand, its named units ("bottle"), and its conversion table
// ("1 bottle = 300 ml", "1 cup = 185 g").
export function ProductUnitsDialog({
  product,
  onClose,
}: {
  product: { id: string; name: string }
  onClose: () => void
}) {
  const db = usePowerSync()
  const { data: current } = useQuery<{ name: string }>(PRODUCT_BRAND_QUERY, [product.id])
  const { data: standardUnits } = useQuery<UnitOption>(UNITS_QUERY)
  const { data: namedUnits } = useQuery<UnitOption>(NAMED_UNITS_QUERY, [product.id])
  const { data: conversions } = useQuery<ConversionRow>(CONVERSIONS_QUERY, [product.id])

  // null = untouched, so the field follows the synced value.
  const [brandDraft, setBrandDraft] = useState<string | null>(null)
  const [fromId, setFromId] = useState<string | null>(null)
  const [amount, setAmount] = useState("")
  const [toId, setToId] = useState<string | null>(null)
  const [newName, setNewName] = useState("")
  const [error, setError] = useState<string | null>(null)

  const savedBrand = current[0]?.name ?? ""
  const units = [...namedUnits, ...standardUnits]
  const from = units.find((u) => u.id === fromId)
  // Standard units in one category already convert, so they aren't offered
  // against each other.
  const targets = units.filter(
    (u) =>
      u.id !== fromId &&
      (u.category === "product" || from?.category === "product" || u.category !== from?.category),
  )
  const label = (u: UnitOption) => (u.category === "product" ? u.name : u.abbreviation)
  const canAdd = Boolean(from && toId && Number(amount.replace(",", ".")) > 0)

  async function submitBrand() {
    await saveBrand(db, randomUUID, product.id, brandDraft ?? savedBrand)
    setBrandDraft(null)
  }

  async function submitConversion() {
    if (!fromId || !toId || !canAdd) return
    const problem = await saveConversion(db, randomUUID, {
      productId: product.id,
      fromUnitId: fromId,
      amount: Number(amount.replace(",", ".")),
      toUnitId: toId,
    })
    setError(problem)
    if (problem) return
    setFromId(null)
    setAmount("")
    setToId(null)
  }

  async function submitName() {
    const problem = await addNamedUnit(db, randomUUID, product.id, newName)
    setError(problem)
    if (!problem) setNewName("")
  }

  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.backdrop} behavior="padding">
        <View style={styles.sheet}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <Text style={styles.title}>{product.name}</Text>

            <Field
              label="Brand"
              value={brandDraft ?? savedBrand}
              onChangeText={setBrandDraft}
              placeholder="(none)"
              maxLength={200}
              autoCapitalize="words"
            />
            <Button
              variant="secondary"
              size="sm"
              disabled={(brandDraft ?? savedBrand).trim() === savedBrand}
              onPress={submitBrand}
            >
              Save brand
            </Button>

            <Text style={styles.heading}>Names for this product</Text>
            {namedUnits.length === 0 ? (
              <Text style={styles.body}>Add the ways it's sold, like bottle, bag or big bag.</Text>
            ) : null}
            {namedUnits.map((u) => (
              <View key={u.id} style={styles.row}>
                <Text style={styles.body}>{u.name}</Text>
                <Pressable
                  onPress={async () => setError(await deleteNamedUnit(db, u.id))}
                  hitSlop={12}
                  accessibilityRole="button"
                  accessibilityLabel={`Delete unit ${u.name}`}
                >
                  <Text style={styles.body}>✕</Text>
                </Pressable>
              </View>
            ))}
            <Field
              label="New name"
              value={newName}
              onChangeText={setNewName}
              placeholder="e.g. bottle"
              maxLength={50}
              autoCapitalize="none"
            />
            <Button variant="secondary" size="sm" disabled={!newName.trim()} onPress={submitName}>
              Add name
            </Button>

            <Text style={styles.heading}>Conversions</Text>
            {conversions.length === 0 ? (
              <Text style={styles.body}>
                Say how units relate, like 1 bottle = 300 ml or 1 cup = 185 g.
              </Text>
            ) : null}
            {conversions.map((c) => (
              <View key={c.id} style={styles.row}>
                <Text style={styles.body}>
                  1 {c.from_name} = {c.amount} {c.to_name}
                </Text>
                <Pressable
                  onPress={() => deleteConversion(db, c.id)}
                  hitSlop={12}
                  accessibilityRole="button"
                  accessibilityLabel={`Delete 1 ${c.from_name} = ${c.amount} ${c.to_name}`}
                >
                  <Text style={styles.body}>✕</Text>
                </Pressable>
              </View>
            ))}

            <Select
              value={fromId}
              onValueChange={(id) => {
                setFromId(id)
                setToId(null)
              }}
              options={units.map((u) => ({ value: u.id, label: `1 ${label(u)}` }))}
              placeholder="Unit…"
            />
            <Field
              label="Holds"
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
              placeholder="0"
            />
            <Select
              value={toId}
              onValueChange={setToId}
              options={targets.map((u) => ({ value: u.id, label: label(u) }))}
              placeholder="Amount unit…"
              disabled={!from}
            />
            <Button variant="secondary" size="sm" disabled={!canAdd} onPress={submitConversion}>
              Set
            </Button>
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <Button size="sm" onPress={onClose}>
              Done
            </Button>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: { backgroundColor: "rgba(19,36,26,0.65)", flex: 1, justifyContent: "flex-end" },
  body: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
  },
  content: { gap: 12, padding: 24, paddingBottom: 40 },
  error: {
    color: semantics.destructive,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
  },
  heading: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.sm,
    marginTop: 8,
  },
  row: { flexDirection: "row", justifyContent: "space-between" },
  sheet: {
    backgroundColor: semantics.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "90%",
  },
  title: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.lg,
  },
})
