import {
  addLocation,
  CURRENCIES,
  deleteLocation,
  HOUSEHOLD_QUERY,
  type HouseholdRow,
  LOCATIONS_QUERY,
  type LocationRow,
  renameLocation,
  setCurrency,
} from "@kitchen-manager/powersync"
import { usePowerSync, useQuery as usePowerSyncQuery } from "@powersync/react"
import { randomUUID } from "expo-crypto"
import { useState } from "react"
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native"

// Household-wide settings: the currency prices are entered in, and where things
// are kept. Reads and writes the local PowerSync database, so it works offline.
export function HouseholdSettings() {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Household</Text>
      <View style={styles.body}>
        <CurrencyField />
        <Locations />
      </View>
    </View>
  )
}

function CurrencyField() {
  const db = usePowerSync()
  const { data } = usePowerSyncQuery<HouseholdRow>(HOUSEHOLD_QUERY)
  const [open, setOpen] = useState(false)
  const household = data[0]
  if (!household) return <Text style={styles.hint}>Loading…</Text>

  const options = household.currency
    ? [...new Set([household.currency, ...CURRENCIES])].sort()
    : CURRENCIES
  return (
    <View style={styles.row}>
      <Text style={styles.label}>Currency for prices</Text>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel="Currency for prices"
        style={styles.picker}
      >
        <Text style={styles.text}>{household.currency ?? "Choose…"} ▾</Text>
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            <ScrollView contentContainerStyle={{ paddingVertical: 8 }}>
              {options.map((code) => (
                <Pressable
                  key={code}
                  onPress={() => {
                    void setCurrency(db, household.id, code)
                    setOpen(false)
                  }}
                  style={({ pressed }) => [
                    styles.option,
                    code === household.currency && styles.optionSelected,
                    pressed && styles.optionPressed,
                  ]}
                >
                  <Text style={styles.text}>{code}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  )
}

function Locations() {
  const db = usePowerSync()
  const { data: locations } = usePowerSyncQuery<LocationRow>(LOCATIONS_QUERY)
  const [name, setName] = useState("")
  const [error, setError] = useState<string | null>(null)

  async function add() {
    const problem = await addLocation(db, randomUUID, name)
    setError(problem)
    if (!problem) setName("")
  }

  return (
    <View style={styles.body}>
      <Text style={styles.label}>Locations</Text>
      {locations.map((l) => (
        <LocationItem key={l.id} location={l} onError={setError} />
      ))}
      <View style={styles.addRow}>
        <TextInput
          style={[styles.input, { flex: 1 }]}
          value={name}
          onChangeText={setName}
          placeholder="Add a location"
          placeholderTextColor="#525252"
          accessibilityLabel="New location name"
          onSubmitEditing={add}
        />
        <Pressable
          onPress={add}
          disabled={!name.trim()}
          style={[styles.addButton, !name.trim() && styles.dim]}
        >
          <Text style={styles.addButtonText}>Add</Text>
        </Pressable>
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Text style={styles.hint}>Deleting a location leaves its items with no location.</Text>
    </View>
  )
}

function LocationItem({
  location,
  onError,
}: {
  location: LocationRow
  onError: (message: string | null) => void
}) {
  const db = usePowerSync()
  const [draft, setDraft] = useState<string | null>(null)

  async function save() {
    if (draft === null) return
    const problem = await renameLocation(db, location.id, draft)
    onError(problem)
    if (!problem) setDraft(null)
  }

  if (draft !== null) {
    return (
      <View style={styles.addRow}>
        <TextInput
          style={[styles.input, { flex: 1 }]}
          value={draft}
          onChangeText={setDraft}
          autoFocus
          accessibilityLabel={`New name for ${location.name}`}
          onSubmitEditing={save}
        />
        <Pressable onPress={save} hitSlop={8}>
          <Text style={styles.link}>Save</Text>
        </Pressable>
        <Pressable
          onPress={() => {
            setDraft(null)
            onError(null)
          }}
          hitSlop={8}
        >
          <Text style={styles.muted}>Cancel</Text>
        </Pressable>
      </View>
    )
  }

  return (
    <View style={styles.item}>
      <Text style={styles.text}>{location.name}</Text>
      <View style={styles.itemActions}>
        <Pressable
          onPress={() => setDraft(location.name)}
          hitSlop={8}
          accessibilityLabel={`Rename ${location.name}`}
        >
          <Text style={styles.muted}>Rename</Text>
        </Pressable>
        <Pressable
          onPress={() => deleteLocation(db, location.id)}
          hitSlop={8}
          accessibilityLabel={`Delete ${location.name}`}
        >
          <Text style={styles.delete}>✕</Text>
        </Pressable>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  section: {
    backgroundColor: "#171717",
    borderColor: "#262626",
    borderRadius: 12,
    borderWidth: 1,
    padding: 20,
  },
  sectionTitle: {
    color: "#a3a3a3",
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 2,
    marginBottom: 14,
    textTransform: "uppercase",
  },
  body: { gap: 12 },
  row: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
  label: { color: "#a3a3a3", fontSize: 14 },
  text: { color: "#e5e5e5", fontSize: 15 },
  hint: { color: "#737373", fontSize: 12 },
  muted: { color: "#a3a3a3", fontSize: 13 },
  link: { color: "#38bdf8", fontSize: 13 },
  delete: { color: "#737373", fontSize: 18 },
  error: { color: "#f87171", fontSize: 13 },
  dim: { opacity: 0.5 },
  picker: {
    borderColor: "#404040",
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  item: {
    alignItems: "center",
    borderColor: "#262626",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  itemActions: { alignItems: "center", flexDirection: "row", gap: 16 },
  addRow: { alignItems: "center", flexDirection: "row", gap: 8 },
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
  addButton: {
    backgroundColor: "#0ea5e9",
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  addButtonText: { color: "#0a0a0a", fontSize: 14, fontWeight: "600" },
  backdrop: {
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    flex: 1,
    justifyContent: "center",
    padding: 24,
  },
  sheet: {
    backgroundColor: "#171717",
    borderColor: "#262626",
    borderRadius: 12,
    borderWidth: 1,
    maxHeight: "70%",
    width: "100%",
  },
  option: { paddingHorizontal: 16, paddingVertical: 14 },
  optionPressed: { backgroundColor: "#262626" },
  optionSelected: { backgroundColor: "rgba(14,165,233,0.08)" },
})
