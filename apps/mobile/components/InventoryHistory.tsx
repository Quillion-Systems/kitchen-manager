import {
  type AmountLeft,
  correctAmountLeft,
  formatPrice,
  formatQty,
  HISTORY_QUERY,
  type HistoryRow,
  historyLabel,
  type InventoryListRow,
  removeEvent,
  roundAmount,
  saveUse,
  toUseForm,
  UNITS_FOR_PRODUCT_QUERY,
  type UseForm,
  WASTE_REASONS,
} from "@kitchen-manager/powersync"
import { usePowerSync, useQuery } from "@powersync/react"
import { type ReactNode, useState } from "react"
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native"

// The dialogs for an item's history: logging a use, and seeing (and fixing)
// everything logged so far. Mirrors apps/web's inventory-history.tsx.

type UnitRow = { id: string; abbreviation: string; category: string }
export type Convert = (qty: number, fromId: string, toId: string) => number | null
type InStandardUnit = (
  qty: number,
  fromId: string,
) => { amount: number; abbreviation: string } | null

// "0.8 Big bag (800 g)": the amount in the item's unit, plus what it holds when
// that's a named unit.
export function amountText(qty: number, row: InventoryListRow, inStandardUnit: InStandardUnit) {
  const main = `${roundAmount(qty)} ${row.unit_abbrev ?? ""}`.trim()
  if (row.unit_category !== "product") return main
  const found = inStandardUnit(qty, row.unit_id)
  return found ? `${main} (${roundAmount(found.amount)} ${found.abbreviation})` : main
}

function Sheet({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.card} onPress={() => {}}>
          <ScrollView contentContainerStyle={styles.cardBody} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  )
}

// A row of tappable options, for the few short choices here.
function Choices<T extends string>({
  options,
  value,
  onChange,
  testID,
}: {
  options: { id: T; label: string }[]
  value: T
  onChange: (id: T) => void
  testID?: string
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} testID={testID}>
      <View style={styles.choices}>
        {options.map((option) => (
          <Pressable
            key={option.id}
            onPress={() => onChange(option.id)}
            accessibilityRole="button"
            accessibilityState={{ selected: option.id === value }}
            style={[styles.choice, option.id === value && styles.choiceSelected]}
          >
            <Text style={option.id === value ? styles.choiceTextSelected : styles.choiceText}>
              {option.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  )
}

// Log some of an item as used or wasted, or (with `entry`) fix an earlier entry.
// Any unit can be used. If the app can't convert it to the item's unit, it says
// so and offers to add a conversion, but saves anyway.
export function UseDialog({
  row,
  entry,
  convert,
  onAddConversion,
  onClose,
}: {
  row: InventoryListRow
  entry?: HistoryRow
  convert: Convert
  onAddConversion: () => void
  onClose: () => void
}) {
  const db = usePowerSync()
  const { data: units } = useQuery<UnitRow>(UNITS_FOR_PRODUCT_QUERY, [row.product_id])
  const [form, setForm] = useState<UseForm>(() => toUseForm(row, entry))
  const [error, setError] = useState<string | null>(null)
  const set = (patch: Partial<UseForm>) => setForm((f) => ({ ...f, ...patch }))

  const unit = units.find((u) => u.id === form.unitId)
  const unconvertible = form.unitId !== row.unit_id && convert(1, form.unitId, row.unit_id) === null

  async function save() {
    const problem = await saveUse(db, row.id, form, entry?.id)
    setError(problem)
    if (!problem) onClose()
  }

  return (
    <Sheet onClose={onClose}>
      <Text style={styles.cardTitle}>
        {entry ? "Fix entry for" : "Use"} {row.product_name ?? "—"}
      </Text>
      <Choices
        options={[
          { id: "used" as const, label: "Used" },
          { id: "wasted" as const, label: "Wasted" },
        ]}
        value={form.kind}
        onChange={(kind) => set({ kind })}
      />
      <View>
        <Text style={styles.label}>Amount</Text>
        <TextInput
          testID="use-qty-input"
          autoFocus
          style={styles.input}
          value={form.qty}
          onChangeText={(qty) => set({ qty })}
          keyboardType="decimal-pad"
          placeholder="0"
          placeholderTextColor="#525252"
        />
      </View>
      <View>
        <Text style={styles.label}>Unit</Text>
        <Choices
          testID="use-unit-choices"
          options={units.map((u) => ({ id: u.id, label: u.abbreviation }))}
          value={form.unitId}
          onChange={(unitId) => set({ unitId })}
        />
      </View>
      {unconvertible ? (
        <View style={styles.warningBox}>
          <Text style={styles.warning}>
            The app doesn't know how much {unit?.abbreviation ?? "this unit"} is in{" "}
            {row.unit_abbrev ?? "the unit you bought"} of {row.product_name}. This will be saved,
            but not taken off the amount left until you add a conversion.
          </Text>
          <Pressable onPress={onAddConversion} hitSlop={8}>
            <Text style={styles.link}>Add a conversion</Text>
          </Pressable>
        </View>
      ) : null}
      {form.kind === "wasted" ? (
        <View>
          <Text style={styles.label}>Why (optional)</Text>
          <Choices
            options={[
              { id: "" as const, label: "—" },
              ...WASTE_REASONS.map((reason) => ({
                id: reason,
                label: `${reason[0]?.toUpperCase()}${reason.slice(1)}`,
              })),
            ]}
            value={form.reason}
            onChange={(reason) => set({ reason })}
          />
        </View>
      ) : null}
      <View>
        <Text style={styles.label}>Date (YYYY-MM-DD)</Text>
        <TextInput
          style={styles.input}
          value={form.date}
          onChangeText={(date) => set({ date })}
          autoCapitalize="none"
          autoCorrect={false}
        />
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <View style={styles.cardActions}>
        <Pressable style={styles.cancelButton} onPress={onClose}>
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </Pressable>
        <Pressable
          testID="use-save-button"
          style={({ pressed }) => [styles.saveButton, pressed && styles.dim]}
          onPress={save}
        >
          <Text style={styles.saveButtonText}>Save</Text>
        </Pressable>
      </View>
    </Sheet>
  )
}

// What was bought, what's left, and every entry since, each removable. Used and
// wasted entries can be fixed. The amount left can be corrected directly.
export function HistoryDialog({
  row,
  amount,
  currency,
  convert,
  inStandardUnit,
  onAddConversion,
  onClose,
}: {
  row: InventoryListRow
  amount: AmountLeft
  currency: string | null
  convert: Convert
  inStandardUnit: InStandardUnit
  onAddConversion: () => void
  onClose: () => void
}) {
  const db = usePowerSync()
  const { data: entries } = useQuery<HistoryRow>(HISTORY_QUERY, [row.id])
  const [fixing, setFixing] = useState<HistoryRow | null>(null)
  const [actual, setActual] = useState("")
  const [error, setError] = useState<string | null>(null)

  async function correct() {
    const problem = await correctAmountLeft(db, row, amount.left, actual)
    setError(problem)
    if (!problem) setActual("")
  }

  const uncountable = (entry: HistoryRow) =>
    entry.unit_id !== null &&
    entry.unit_id !== row.unit_id &&
    convert(1, entry.unit_id, row.unit_id) === null

  // One modal at a time: fixing an entry replaces this dialog until it closes.
  if (fixing) {
    return (
      <UseDialog
        row={row}
        entry={fixing}
        convert={convert}
        onAddConversion={onAddConversion}
        onClose={() => setFixing(null)}
      />
    )
  }

  const purchased = (row.purchased_at ?? row.created_at ?? "").slice(0, 10)
  return (
    <Sheet onClose={onClose}>
      <Text style={styles.cardTitle}>{row.product_name ?? "—"}</Text>
      <Text style={styles.detail}>
        <Text style={styles.label}>Bought </Text>
        {amountText(formatQty(row.qty), row, inStandardUnit)} on {purchased}
        {row.price ? ` for ${formatPrice(row.price, currency)}` : ""}
      </Text>
      <Text style={styles.detail} testID="history-amount-left">
        <Text style={styles.label}>Left </Text>
        {amountText(amount.left, row, inStandardUnit)}
      </Text>
      {amount.uncounted > 0 ? (
        <View style={styles.warningBox}>
          <Text style={styles.warning}>
            Entries marked "not counted" are in a unit the app can't convert yet.
          </Text>
          <Pressable onPress={onAddConversion} hitSlop={8}>
            <Text style={styles.link}>Add a conversion</Text>
          </Pressable>
        </View>
      ) : null}

      <View style={styles.correctRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>Actually left ({row.unit_abbrev ?? ""})</Text>
          <TextInput
            style={styles.input}
            value={actual}
            onChangeText={setActual}
            keyboardType="decimal-pad"
            placeholder={String(roundAmount(amount.left))}
            placeholderTextColor="#525252"
          />
        </View>
        <Pressable
          style={({ pressed }) => [styles.cancelButton, (!actual.trim() || pressed) && styles.dim]}
          disabled={!actual.trim()}
          onPress={correct}
        >
          <Text style={styles.cancelButtonText}>Correct</Text>
        </Pressable>
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}

      {entries.length === 0 ? <Text style={styles.label}>Nothing logged yet.</Text> : null}
      {entries.map((entry) => (
        <View key={entry.id} style={styles.entry}>
          <View style={{ flex: 1 }}>
            <Text style={styles.entryText}>{historyLabel(entry)}</Text>
            <Text style={styles.label}>
              {entry.occurred_at.slice(0, 10)}
              {uncountable(entry) ? " · not counted" : ""}
            </Text>
          </View>
          {entry.kind === "used" || entry.kind === "wasted" ? (
            <Pressable
              onPress={() => setFixing(entry)}
              hitSlop={8}
              accessibilityLabel={`Edit ${historyLabel(entry)}`}
            >
              <Text style={styles.action}>Edit</Text>
            </Pressable>
          ) : null}
          <Pressable
            onPress={() => removeEvent(db, entry.id)}
            hitSlop={8}
            accessibilityLabel={`Remove ${historyLabel(entry)}`}
          >
            <Text style={styles.remove}>✕</Text>
          </Pressable>
        </View>
      ))}
      <View style={styles.cardActions}>
        <Pressable style={styles.cancelButton} onPress={onClose}>
          <Text style={styles.cancelButtonText}>Close</Text>
        </Pressable>
      </View>
    </Sheet>
  )
}

const styles = StyleSheet.create({
  backdrop: {
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    flex: 1,
    justifyContent: "center",
    padding: 24,
  },
  card: {
    backgroundColor: "#171717",
    borderColor: "#262626",
    borderRadius: 12,
    borderWidth: 1,
    maxHeight: "90%",
    width: "100%",
  },
  cardBody: { gap: 12, padding: 20 },
  cardTitle: { color: "#e5e5e5", fontSize: 16, fontWeight: "600" },
  cardActions: { flexDirection: "row", gap: 10, justifyContent: "flex-end", marginTop: 4 },
  label: { color: "#a3a3a3", fontSize: 12, marginBottom: 4 },
  detail: { color: "#e5e5e5", fontSize: 14 },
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
  choices: { flexDirection: "row", gap: 8 },
  choice: {
    borderColor: "#404040",
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  choiceSelected: { backgroundColor: "rgba(14,165,233,0.15)", borderColor: "#0ea5e9" },
  choiceText: { color: "#d4d4d4", fontSize: 14 },
  choiceTextSelected: { color: "#7dd3fc", fontSize: 14, fontWeight: "600" },
  warningBox: {
    borderColor: "rgba(180, 83, 9, 0.6)",
    borderRadius: 8,
    borderWidth: 1,
    gap: 8,
    padding: 10,
  },
  warning: { color: "#fcd34d", fontSize: 13 },
  link: { color: "#38bdf8", fontSize: 13 },
  correctRow: { alignItems: "flex-end", flexDirection: "row", gap: 8 },
  entry: {
    alignItems: "center",
    borderColor: "#262626",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  entryText: { color: "#e5e5e5", fontSize: 14 },
  action: { color: "#a3a3a3", fontSize: 13 },
  remove: { color: "#737373", fontSize: 16 },
  error: { color: "#f87171", fontSize: 13 },
  cancelButton: {
    borderColor: "#404040",
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  cancelButtonText: { color: "#d4d4d4", fontSize: 14, fontWeight: "500" },
  saveButton: {
    backgroundColor: "#0ea5e9",
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  saveButtonText: { color: "#0a0a0a", fontSize: 14, fontWeight: "600" },
  dim: { opacity: 0.6 },
})
