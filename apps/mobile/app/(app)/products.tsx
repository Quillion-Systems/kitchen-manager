import {
  matchesTags,
  PRODUCTS_QUERY,
  type ProductRow,
  saveProduct,
  TAG_LINKS_QUERY,
  type Tag,
  type TagLinkRow,
  tagsByProduct,
  tagsInUse,
  toggleTag,
  toProductForm,
} from "@kitchen-manager/powersync"
import { usePowerSync, useQuery as usePowerSyncQuery } from "@powersync/react"
import { randomUUID } from "expo-crypto"
import { Link } from "expo-router"
import { useState } from "react"
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native"
import { BarcodeScanDialog } from "../../components/BarcodeScanDialog"
import { ProductDetailsFields } from "../../components/ProductDetailsFields"
import { ProductUnitsDialog } from "../../components/ProductUnitsDialog"
import { TagChips, TagFilter } from "../../components/Tags"

// Local-first: reads and writes go straight to the on-device SQLite mirror.
// usePowerSyncQuery is live — it re-runs whenever the product table changes,
// whether from a local write or a row synced down from the server. The
// connector uploads local writes to the API in the background (see
// packages/powersync/src/connector.ts).
export default function Products() {
  const db = usePowerSync()
  const [form, setForm] = useState(() => toProductForm())
  const [addError, setAddError] = useState<string | null>(null)
  const [editing, setEditing] = useState<ProductRow | null>(null)
  const [unitsFor, setUnitsFor] = useState<ProductRow | null>(null)
  const [scannerOpen, setScannerOpen] = useState(false)
  const { data: products, isLoading } = usePowerSyncQuery<ProductRow>(PRODUCTS_QUERY)
  const { data: links } = usePowerSyncQuery<TagLinkRow>(TAG_LINKS_QUERY)
  // Tag ids to filter by; forgotten when leaving the screen.
  const [filter, setFilter] = useState<ReadonlySet<string>>(new Set())
  const tagsOf = tagsByProduct(links)
  const filterTags = tagsInUse(
    links,
    products.map((p) => p.id),
  )
  // A tag can go (deleted, merged) while it's picked; ignore it then.
  const active = new Set([...filter].filter((id) => filterTags.some((t) => t.id === id)))
  const shown = products.filter((p) => matchesTags(tagsOf.get(p.id), active))

  async function add() {
    if (!form.name.trim()) return
    const problem = await saveProduct(db, form, { id: randomUUID(), isNew: true })
    setAddError(problem)
    if (!problem) setForm(toProductForm())
  }

  const remove = (id: string) => db.execute("DELETE FROM product WHERE id = ?", [id])

  return (
    <KeyboardAvoidingView style={styles.root} behavior="padding">
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Link href="/" style={styles.back}>
          ← Just in Thyme
        </Link>
        <Text style={styles.title}>Products</Text>

        <View style={styles.addRow}>
          <TextInput
            testID="product-name-input"
            style={styles.input}
            value={form.name}
            onChangeText={(name) => {
              setForm({ ...form, name })
              if (addError) setAddError(null)
            }}
            placeholder="Product name…"
            placeholderTextColor="#525252"
            autoCapitalize="sentences"
            returnKeyType="done"
            onSubmitEditing={add}
          />
          <Pressable
            testID="product-scan-button"
            onPress={() => setScannerOpen(true)}
            accessibilityLabel="Scan a barcode"
            style={({ pressed }) => [styles.scanButton, pressed && styles.buttonDim]}
          >
            <Text style={styles.scanButtonText}>Scan</Text>
          </Pressable>
          <Pressable
            testID="product-add-button"
            style={({ pressed }) => [
              styles.addButton,
              (!form.name.trim() || pressed) && styles.buttonDim,
            ]}
            onPress={add}
            disabled={!form.name.trim()}
          >
            <Text style={styles.addButtonText}>Add</Text>
          </Pressable>
        </View>
        <ProductDetailsFields form={form} onChange={setForm} />
        {addError ? (
          <Text testID="product-add-error" style={styles.error}>
            {addError}
          </Text>
        ) : null}

        {isLoading ? (
          <Text style={styles.hint}>Loading…</Text>
        ) : products.length === 0 ? (
          <Text style={styles.hint}>No products yet — add your first above.</Text>
        ) : (
          <View style={styles.list}>
            <TagFilter
              tags={filterTags}
              selected={active}
              onToggle={(id) => setFilter(toggleTag(active, id))}
              onClear={() => setFilter(new Set())}
              shown={shown.length}
              total={products.length}
            />
            {shown.map((p) => (
              <View key={p.id} style={styles.row}>
                <View style={styles.rowMain}>
                  <Text style={styles.rowName} numberOfLines={1}>
                    {p.name}
                    {p.is_non_food ? <Text style={styles.tag}>{"  "}Non-food</Text> : null}
                  </Text>
                  <TagChips tags={tagsOf.get(p.id) ?? []} />
                </View>
                <View style={styles.rowActions}>
                  <Pressable
                    onPress={() => setUnitsFor(p)}
                    hitSlop={8}
                    accessibilityLabel={`Brand and units for ${p.name}`}
                  >
                    <Text style={styles.editButton}>Units</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setEditing(p)}
                    hitSlop={8}
                    accessibilityLabel={`Edit ${p.name}`}
                  >
                    <Text style={styles.editButton}>Edit</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => remove(p.id)}
                    hitSlop={8}
                    accessibilityLabel={`Delete ${p.name}`}
                  >
                    <Text style={styles.deleteButton}>✕</Text>
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {editing ? (
        <EditModal
          row={editing}
          tags={tagsOf.get(editing.id) ?? []}
          onClose={() => setEditing(null)}
        />
      ) : null}

      {unitsFor ? (
        <ProductUnitsDialog product={unitsFor} onClose={() => setUnitsFor(null)} />
      ) : null}

      <BarcodeScanDialog
        visible={scannerOpen}
        onResolve={() => setScannerOpen(false)}
        onClose={() => setScannerOpen(false)}
      />
    </KeyboardAvoidingView>
  )
}

function EditModal({ row, tags, onClose }: { row: ProductRow; tags: Tag[]; onClose: () => void }) {
  const db = usePowerSync()
  const [form, setForm] = useState(() =>
    toProductForm(
      row,
      tags.map((t) => t.name),
    ),
  )
  const [error, setError] = useState<string | null>(null)

  async function save() {
    const problem = await saveProduct(db, form, { id: row.id, isNew: false })
    setError(problem)
    if (!problem) onClose()
  }

  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.backdrop} behavior="padding">
        {/* Sits behind the card, so taps outside it close the modal without the
            card's ScrollView being nested in a Pressable. */}
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" />
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Edit product</Text>
          <ScrollView
            style={styles.cardScroll}
            contentContainerStyle={styles.cardContent}
            keyboardShouldPersistTaps="handled"
          >
            <TextInput
              style={styles.cardInput}
              value={form.name}
              onChangeText={(name) => setForm({ ...form, name })}
              placeholder="Product name…"
              placeholderTextColor="#525252"
              accessibilityLabel="Name"
              returnKeyType="done"
              onSubmitEditing={save}
            />
            <ProductDetailsFields form={form} onChange={setForm} productId={row.id} nutritionOpen />
          </ScrollView>
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <View style={styles.cardActions}>
            <Pressable style={styles.cancelButton} onPress={onClose}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.saveButton, pressed && styles.buttonDim]}
              onPress={save}
            >
              <Text style={styles.saveButtonText}>Save</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}

const styles = StyleSheet.create({
  root: { backgroundColor: "#0a0a0a", flex: 1 },
  scroll: { gap: 16, padding: 24, paddingTop: 72 },
  back: {
    color: "#737373",
    fontSize: 12,
    letterSpacing: 2,
    textTransform: "uppercase",
  },
  title: { color: "#e5e5e5", fontSize: 24, fontWeight: "600", marginTop: 4 },
  addRow: { flexDirection: "row", gap: 8, marginTop: 8 },
  input: {
    backgroundColor: "#171717",
    borderColor: "#404040",
    borderRadius: 8,
    borderWidth: 1,
    color: "#e5e5e5",
    flex: 1,
    fontSize: 15,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  addButton: {
    alignItems: "center",
    backgroundColor: "#0ea5e9",
    borderRadius: 8,
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  addButtonText: { color: "#0a0a0a", fontSize: 15, fontWeight: "600" },
  scanButton: {
    alignItems: "center",
    backgroundColor: "transparent",
    borderColor: "#404040",
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  scanButtonText: { color: "#a3a3a3", fontSize: 14, fontWeight: "500" },
  buttonDim: { opacity: 0.6 },
  error: { color: "#f87171", fontSize: 14 },
  hint: { color: "#737373", fontSize: 14, marginTop: 8 },
  list: { gap: 8, marginTop: 8 },
  row: {
    alignItems: "center",
    backgroundColor: "#171717",
    borderColor: "#262626",
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  rowMain: { flexShrink: 1, gap: 4 },
  rowName: { color: "#e5e5e5", flexShrink: 1, fontSize: 15 },
  tag: { color: "#737373", fontSize: 12 },
  rowActions: { alignItems: "center", flexDirection: "row", gap: 16, marginLeft: 12 },
  editButton: { color: "#a3a3a3", fontSize: 13 },
  deleteButton: { color: "#737373", fontSize: 18 },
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
    flexShrink: 1,
    gap: 12,
    padding: 20,
    width: "100%",
  },
  cardScroll: { flexGrow: 0, flexShrink: 1 },
  cardContent: { gap: 12 },
  cardTitle: { color: "#e5e5e5", fontSize: 16, fontWeight: "600" },
  cardInput: {
    backgroundColor: "#0a0a0a",
    borderColor: "#404040",
    borderRadius: 8,
    borderWidth: 1,
    color: "#e5e5e5",
    fontSize: 15,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  cardActions: { flexDirection: "row", gap: 10, justifyContent: "flex-end", marginTop: 4 },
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
})
