import {
  addLocation,
  addSlot,
  CURRENCIES,
  deleteLocation,
  deleteSlot,
  deleteTag,
  HOUSEHOLD_QUERY,
  type HouseholdRow,
  LOCATIONS_QUERY,
  type LocationRow,
  MEAL_SLOTS_QUERY,
  type MealSlotRow,
  mergeTags,
  moveSlot,
  RECIPE_TAGS_QUERY,
  renameLocation,
  renameSlot,
  renameTag,
  setCurrency,
  TAG_NAME_MAX,
  TAGS_QUERY,
  type TagKind,
  type TagRow,
} from "@kitchen-manager/powersync"
import { usePowerSync, useQuery as usePowerSyncQuery } from "@powersync/react"
import { randomUUID } from "expo-crypto"
import { useState } from "react"
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native"

// Household-wide settings: the currency prices are entered in, where things
// are kept, meal plan slots, and product and recipe tags. Reads and writes the local PowerSync database, so it works offline.
export function HouseholdSettings() {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Household</Text>
      <View style={styles.body}>
        <CurrencyField />
        <Locations />
        <MealSlots />
        <Tags kind="product" />
        <Tags kind="recipe" />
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

// The meal plan's slots ("Breakfast", "Dinner"): add, rename, reorder,
// delete. "Other" is always there and isn't listed.
function MealSlots() {
  const db = usePowerSync()
  const { data: slots } = usePowerSyncQuery<MealSlotRow>(MEAL_SLOTS_QUERY)
  const [name, setName] = useState("")
  const [error, setError] = useState<string | null>(null)

  async function add() {
    const problem = await addSlot(db, name, slots)
    setError(problem)
    if (!problem) setName("")
  }

  return (
    <View style={styles.body}>
      <Text style={styles.label}>Meals</Text>
      {slots.length === 0 ? (
        <Text style={styles.hint}>No meals: each day of the meal plan is one plain list.</Text>
      ) : null}
      {slots.map((slot, index) => (
        <MealSlotItem key={slot.id} slot={slot} slots={slots} index={index} onError={setError} />
      ))}
      <View style={styles.addRow}>
        <TextInput
          style={[styles.input, { flex: 1 }]}
          value={name}
          onChangeText={setName}
          placeholder="Add a meal, e.g. Brunch"
          placeholderTextColor="#525252"
          accessibilityLabel="New meal name"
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
      <Text style={styles.hint}>
        The meal plan splits each day into these, plus "Other". Deleting one moves what's planned in
        it to Other.
      </Text>
    </View>
  )
}

function MealSlotItem({
  slot,
  slots,
  index,
  onError,
}: {
  slot: MealSlotRow
  slots: MealSlotRow[]
  index: number
  onError: (message: string | null) => void
}) {
  const db = usePowerSync()
  const [draft, setDraft] = useState<string | null>(null)

  async function save() {
    if (draft === null) return
    const problem = await renameSlot(db, slot.id, draft, slots)
    onError(problem)
    if (!problem) setDraft(null)
  }

  function confirmDelete() {
    Alert.alert(`Delete "${slot.name}"?`, "What's planned in it moves to Other.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => deleteSlot(db, slot.id) },
    ])
  }

  if (draft !== null) {
    return (
      <View style={styles.addRow}>
        <TextInput
          style={[styles.input, { flex: 1 }]}
          value={draft}
          onChangeText={setDraft}
          autoFocus
          accessibilityLabel={`New name for meal ${slot.name}`}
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

  const first = index === 0
  const last = index === slots.length - 1
  return (
    <View style={styles.item}>
      <Text style={styles.text}>{slot.name}</Text>
      <View style={styles.itemActions}>
        <Pressable
          disabled={first}
          onPress={() => moveSlot(db, slots, index, -1)}
          hitSlop={8}
          accessibilityLabel={`Move meal ${slot.name} up`}
        >
          <Text style={[styles.muted, first && styles.dim]}>↑</Text>
        </Pressable>
        <Pressable
          disabled={last}
          onPress={() => moveSlot(db, slots, index, 1)}
          hitSlop={8}
          accessibilityLabel={`Move meal ${slot.name} down`}
        >
          <Text style={[styles.muted, last && styles.dim]}>↓</Text>
        </Pressable>
        <Pressable
          onPress={() => setDraft(slot.name)}
          hitSlop={8}
          accessibilityLabel={`Rename meal ${slot.name}`}
        >
          <Text style={styles.muted}>Rename</Text>
        </Pressable>
        <Pressable
          onPress={confirmDelete}
          hitSlop={8}
          accessibilityLabel={`Delete meal ${slot.name}`}
        >
          <Text style={styles.delete}>✕</Text>
        </Pressable>
      </View>
    </View>
  )
}

// "3 products", "1 recipe".
const things = (kind: TagKind) => (n: number) => `${n} ${kind}${n === 1 ? "" : "s"}`

// Product or recipe tags: rename, merge (when renaming onto a taken name),
// delete. New tags are made while tagging a product or recipe.
function Tags({ kind }: { kind: TagKind }) {
  const { data: tags } = usePowerSyncQuery<TagRow>(
    kind === "product" ? TAGS_QUERY : RECIPE_TAGS_QUERY,
  )
  return (
    <View style={styles.body}>
      <Text style={styles.label}>{kind === "product" ? "Product tags" : "Recipe tags"}</Text>
      {tags.length === 0 ? (
        <Text style={styles.hint}>No tags yet. Add them while editing a {kind}.</Text>
      ) : null}
      {tags.map((t) => (
        <TagItem key={t.id} tag={t} kind={kind} />
      ))}
      <Text style={styles.hint}>
        New tags are added from a {kind}. Deleting a tag takes it off every {kind}.
      </Text>
    </View>
  )
}

function TagItem({ tag, kind }: { tag: TagRow; kind: TagKind }) {
  const products = things(kind)
  // "tag" for products (as before), "recipe tag" for recipes, so labels stay
  // unique when both lists have a tag called "Baking".
  const tagWord = kind === "product" ? "tag" : "recipe tag"
  const db = usePowerSync()
  const [draft, setDraft] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  // Set when the rename was refused because another tag has the name.
  const [clash, setClash] = useState<TagRow | null>(null)
  const [merge, setMerge] = useState(false)
  const [keep, setKeep] = useState<"theirs" | "mine">("theirs")
  const [confirmDelete, setConfirmDelete] = useState(false)

  const reset = () => {
    setDraft(null)
    setError(null)
    setClash(null)
    setMerge(false)
    setKeep("theirs")
  }

  async function save() {
    if (draft === null) return
    if (clash && merge) {
      const problem = await mergeTags(
        db,
        tag.id,
        clash.id,
        keep === "theirs" ? clash.name : tag.name,
        kind,
      )
      if (problem) setError(problem)
      else reset()
      return
    }
    const result = await renameTag(db, tag.id, draft, kind)
    setError(result.problem)
    setClash(result.problem ? (result.clash ?? null) : null)
    setMerge(false)
    if (!result.problem) reset()
  }

  if (confirmDelete) {
    return (
      <View style={[styles.item, styles.itemDanger]}>
        <Text style={[styles.text, { flex: 1 }]}>
          Delete "{tag.name}"? It comes off {products(tag.use_count)}.
        </Text>
        <View style={styles.itemActions}>
          <Pressable
            onPress={() => deleteTag(db, tag.id, kind)}
            hitSlop={8}
            accessibilityRole="button"
          >
            <Text style={styles.error}>Delete</Text>
          </Pressable>
          <Pressable onPress={() => setConfirmDelete(false)} hitSlop={8} accessibilityRole="button">
            <Text style={styles.muted}>Cancel</Text>
          </Pressable>
        </View>
      </View>
    )
  }

  if (draft === null) {
    return (
      <View style={styles.item}>
        <Text style={styles.text}>
          {tag.name} <Text style={styles.hint}>{products(tag.use_count)}</Text>
        </Text>
        <View style={styles.itemActions}>
          <Pressable
            onPress={() => setDraft(tag.name)}
            hitSlop={8}
            accessibilityLabel={`Rename ${tagWord} ${tag.name}`}
          >
            <Text style={styles.muted}>Rename</Text>
          </Pressable>
          <Pressable
            onPress={() => setConfirmDelete(true)}
            hitSlop={8}
            accessibilityLabel={`Delete ${tagWord} ${tag.name}`}
          >
            <Text style={styles.delete}>✕</Text>
          </Pressable>
        </View>
      </View>
    )
  }

  const choice = (value: "theirs" | "mine", label: string) => (
    <Pressable
      onPress={() => setKeep(value)}
      accessibilityRole="radio"
      accessibilityState={{ checked: keep === value }}
      style={[styles.choice, keep === value && styles.choiceOn]}
    >
      <Text style={styles.text}>{label}</Text>
    </Pressable>
  )

  return (
    <View style={styles.body}>
      <View style={styles.addRow}>
        <TextInput
          style={[styles.input, { flex: 1 }]}
          value={draft}
          maxLength={TAG_NAME_MAX}
          onChangeText={(text) => {
            setDraft(text)
            setError(null)
            setClash(null)
            setMerge(false)
          }}
          autoFocus
          accessibilityLabel={`New name for ${tag.name}`}
          onSubmitEditing={save}
        />
        <Pressable onPress={save} hitSlop={8} accessibilityRole="button">
          <Text style={styles.link}>{clash && merge ? "Merge" : "Save"}</Text>
        </Pressable>
        <Pressable onPress={reset} hitSlop={8} accessibilityRole="button">
          <Text style={styles.muted}>Cancel</Text>
        </Pressable>
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {clash ? (
        <View style={styles.mergeBox}>
          <Pressable
            onPress={() => setMerge(!merge)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: merge }}
            style={styles.checkRow}
          >
            <Text style={styles.text}>{merge ? "☑" : "☐"}</Text>
            <Text style={[styles.text, { flex: 1 }]}>
              Merge "{tag.name}" into "{clash.name}" instead. Its {products(tag.use_count)} get the
              merged tag. This can't be undone.
            </Text>
          </Pressable>
          {merge ? (
            <View style={styles.body}>
              <Text style={styles.hint}>Keep the name</Text>
              <View style={styles.addRow}>
                {choice("theirs", clash.name)}
                {choice("mine", tag.name)}
              </View>
            </View>
          ) : null}
        </View>
      ) : null}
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
  itemDanger: { borderColor: "#7f1d1d" },
  mergeBox: { borderColor: "#262626", borderRadius: 8, borderWidth: 1, gap: 10, padding: 12 },
  checkRow: { alignItems: "flex-start", flexDirection: "row", gap: 8 },
  choice: {
    borderColor: "#404040",
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  choiceOn: { borderColor: "#0ea5e9" },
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
