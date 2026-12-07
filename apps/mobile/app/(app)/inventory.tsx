import {
  AMOUNT_EVENTS_QUERY,
  type AmountEvent,
  type AmountLeft,
  deleteInventory,
  formatPrice,
  freshnessLabel,
  GRAPH_CONVERSIONS_QUERY,
  GRAPH_UNITS_QUERY,
  type GraphConversion,
  type GraphUnit,
  HOUSEHOLD_QUERY,
  type HouseholdRow,
  INVENTORY_LIST_QUERY,
  type InventoryForm,
  type InventoryListRow,
  LOCATIONS_QUERY,
  type LocationRow,
  lastDetailsForProduct,
  makeConverter,
  markOpened,
  matchesTags,
  openedLabel,
  saveInventory,
  sortInventory,
  TAG_LINKS_QUERY,
  type TagLinkRow,
  tagsByProduct,
  tagsInUse,
  toggleTag,
  toInventoryForm,
  UNITS_FOR_PRODUCT_QUERY,
  uncountedLabel,
  withAmountLeft,
} from "@kitchen-manager/powersync"
import { usePowerSync, useQuery as usePowerSyncQuery } from "@powersync/react"
import { randomUUID } from "expo-crypto"
import { Link } from "expo-router"
import { useCallback, useEffect, useState } from "react"
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native"
import { BarcodeScanDialog } from "../../components/BarcodeScanDialog"
import { amountText, HistoryDialog, UseDialog } from "../../components/InventoryHistory"
import { ProductUnitsDialog } from "../../components/ProductUnitsDialog"
import { TagFilter } from "../../components/Tags"
import { useSession } from "../../lib/auth-client"

type ProductRow = { id: string; name: string }
type UnitRow = { id: string; abbreviation: string; category: string }
type Db = ReturnType<typeof usePowerSync>
type FieldOptions = { locations: LocationRow[]; currency: string | null }

type Listed = { row: InventoryListRow; amount: AmountLeft }

export default function Inventory() {
  const db = usePowerSync()
  const { data: session } = useSession()
  const userId = session?.user.id ?? null

  const { data: products } = usePowerSyncQuery<ProductRow>(
    "SELECT id, name FROM product ORDER BY lower(name)",
  )
  const { data: graphUnits } = usePowerSyncQuery<GraphUnit>(GRAPH_UNITS_QUERY)
  const { data: graphConversions } = usePowerSyncQuery<GraphConversion>(GRAPH_CONVERSIONS_QUERY)
  const { data: events } = usePowerSyncQuery<AmountEvent>(AMOUNT_EVENTS_QUERY)
  const { data: locations } = usePowerSyncQuery<LocationRow>(LOCATIONS_QUERY)
  const { data: households } = usePowerSyncQuery<HouseholdRow>(HOUSEHOLD_QUERY)
  const currency = households[0]?.currency ?? null
  const { data: unsorted, isLoading } = usePowerSyncQuery<InventoryListRow>(INVENTORY_LIST_QUERY)
  const listed = withAmountLeft(sortInventory(unsorted), events, graphUnits, graphConversions)
  // Filtering by the product's tags; forgotten when leaving the screen.
  const { data: links } = usePowerSyncQuery<TagLinkRow>(TAG_LINKS_QUERY)
  const [filter, setFilter] = useState<ReadonlySet<string>>(new Set())
  const tagsOf = tagsByProduct(links)
  const filterTags = tagsInUse(
    links,
    listed.map((item) => item.row.product_id),
  )
  // A tag can go (deleted, merged) while it's picked; ignore it then.
  const active = new Set([...filter].filter((id) => filterTags.some((t) => t.id === id)))
  const matches = (item: Listed) => matchesTags(tagsOf.get(item.row.product_id), active)
  // Used up: off the main list, history kept.
  const unfinishedCount = listed.filter((item) => !item.amount.finished).length
  const current = listed.filter((item) => !item.amount.finished && matches(item))
  const finished = listed.filter((item) => item.amount.finished && matches(item))
  const options = { locations, currency }

  const [editing, setEditing] = useState<InventoryListRow | null>(null)
  // Dialogs by item id, so they follow the item's live amount left.
  const [using, setUsing] = useState<string | null>(null)
  const [historyOf, setHistoryOf] = useState<string | null>(null)
  const [conversionsFor, setConversionsFor] = useState<{ id: string; name: string } | null>(null)
  const [showFinished, setShowFinished] = useState(false)

  const converterFor = (productId: string) => makeConverter(graphUnits, graphConversions, productId)
  const find = (id: string | null) => listed.find((item) => item.row.id === id)
  const usingItem = find(using)
  const historyItem = find(historyOf)
  // One modal at a time on mobile: the conversion editor replaces the dialog
  // that asked for it.
  const addConversion = (row: InventoryListRow) => {
    setUsing(null)
    setHistoryOf(null)
    setConversionsFor({ id: row.product_id, name: row.product_name ?? "—" })
  }

  const renderRow = ({ row, amount }: Listed) => {
    const opened = openedLabel(row)
    const name = row.product_name ?? "row"
    const warning = uncountedLabel(amount.uncounted)
    const meta = [freshnessLabel(row), opened, row.price ? formatPrice(row.price, currency) : null]
      .filter(Boolean)
      .join(" · ")
    return (
      <View key={row.id} style={[styles.row, amount.finished && styles.rowFinished]}>
        <View style={styles.rowTop}>
          <Text style={styles.rowName} numberOfLines={1}>
            {row.product_name ?? "—"}
          </Text>
          <Text style={styles.rowQty}>
            {amount.finished
              ? "Used up"
              : amountText(amount.left, row, converterFor(row.product_id).inStandardUnit)}
          </Text>
        </View>
        {row.location_name ? <Text style={styles.rowLocation}>{row.location_name}</Text> : null}
        {meta ? <Text style={styles.rowMeta}>{meta}</Text> : null}
        {warning ? (
          <Pressable onPress={() => addConversion(row)} hitSlop={4}>
            <Text style={styles.warning}>
              {warning} <Text style={styles.hintLink}>Add a conversion</Text>
            </Text>
          </Pressable>
        ) : null}
        {row.notes ? (
          <Text style={styles.rowMeta} numberOfLines={2}>
            {row.notes}
          </Text>
        ) : null}
        <View style={styles.rowActions}>
          {amount.finished ? null : (
            <Pressable
              onPress={() => setUsing(row.id)}
              hitSlop={8}
              accessibilityLabel={`Use ${name}`}
            >
              <Text style={styles.useButton}>Use</Text>
            </Pressable>
          )}
          {opened || amount.finished ? null : (
            <Pressable
              onPress={() => markOpened(db, row.id)}
              hitSlop={8}
              accessibilityLabel={`Mark ${name} opened`}
            >
              <Text style={styles.editButton}>Mark opened</Text>
            </Pressable>
          )}
          <Pressable
            onPress={() => setHistoryOf(row.id)}
            hitSlop={8}
            accessibilityLabel={`History of ${name}`}
          >
            <Text style={styles.editButton}>History</Text>
          </Pressable>
          <Pressable
            onPress={() => setEditing(row)}
            hitSlop={8}
            accessibilityLabel={`Edit ${name}`}
          >
            <Text style={styles.editButton}>Edit</Text>
          </Pressable>
          <Pressable
            onPress={() => deleteInventory(db, row.id)}
            hitSlop={8}
            accessibilityLabel={`Delete ${name}`}
          >
            <Text style={styles.deleteButton}>✕</Text>
          </Pressable>
        </View>
      </View>
    )
  }

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Link href="/" style={styles.back}>
          ← Just in Thyme
        </Link>
        <Text style={styles.title}>Inventory</Text>

        {products.length === 0 ? (
          <Text style={styles.hint}>
            Add a{" "}
            <Link href="/products" style={styles.hintLink}>
              product
            </Link>{" "}
            first, then log inventory for it here.
          </Text>
        ) : userId ? (
          <AddForm db={db} userId={userId} products={products} {...options} />
        ) : null}

        <TagFilter
          tags={filterTags}
          selected={active}
          onToggle={(id) => setFilter(toggleTag(active, id))}
          onClear={() => setFilter(new Set())}
          shown={current.length}
          total={unfinishedCount}
        />

        {isLoading ? (
          <Text style={styles.hint}>Loading…</Text>
        ) : current.length === 0 && products.length > 0 ? (
          <Text style={styles.hint}>
            {active.size > 0
              ? "Nothing with these tags."
              : finished.length
                ? "Everything's used up."
                : "No inventory yet — add your first above."}
          </Text>
        ) : (
          <View style={styles.list}>{current.map(renderRow)}</View>
        )}

        {finished.length > 0 ? (
          <View style={styles.list}>
            <Pressable onPress={() => setShowFinished((v) => !v)} hitSlop={8}>
              <Text style={styles.hint}>
                {showFinished ? "Hide" : "Show"} used up ({finished.length})
              </Text>
            </Pressable>
            {showFinished ? finished.map(renderRow) : null}
          </View>
        ) : null}
      </ScrollView>

      {editing ? (
        <EditModal db={db} row={editing} {...options} onClose={() => setEditing(null)} />
      ) : null}
      {usingItem ? (
        <UseDialog
          row={usingItem.row}
          convert={converterFor(usingItem.row.product_id).convert}
          onAddConversion={() => addConversion(usingItem.row)}
          onClose={() => setUsing(null)}
        />
      ) : null}
      {historyItem ? (
        <HistoryDialog
          row={historyItem.row}
          amount={historyItem.amount}
          currency={currency}
          convert={converterFor(historyItem.row.product_id).convert}
          inStandardUnit={converterFor(historyItem.row.product_id).inStandardUnit}
          onAddConversion={() => addConversion(historyItem.row)}
          onClose={() => setHistoryOf(null)}
        />
      ) : null}
      {conversionsFor ? (
        <ProductUnitsDialog product={conversionsFor} onClose={() => setConversionsFor(null)} />
      ) : null}
    </KeyboardAvoidingView>
  )
}

// Everything but the product picker, shared by the add form and the edit modal.
function InventoryFields({
  form,
  onChange,
  locations,
  currency,
  testIDPrefix,
}: FieldOptions & {
  form: InventoryForm
  onChange: (form: InventoryForm) => void
  testIDPrefix?: string
}) {
  const set = (patch: Partial<InventoryForm>) => onChange({ ...form, ...patch })
  // The product's named units, then the standard ones.
  const { data: units } = usePowerSyncQuery<UnitRow>(UNITS_FOR_PRODUCT_QUERY, [form.productId])

  // After switching product, a named unit of the old one no longer applies.
  useEffect(() => {
    if (units.length > 0 && !units.some((u) => u.id === form.unitId)) {
      const fallback = units.find((u) => u.category !== "product") ?? units[0]
      if (fallback) onChange({ ...form, unitId: fallback.id })
    }
  }, [units, form, onChange])
  const unitText = (u: UnitRow) =>
    u.category === "product" ? u.abbreviation : `${u.abbreviation} · ${u.category}`
  const tid = (name: string) => (testIDPrefix ? `${testIDPrefix}-${name}` : undefined)
  const selectedUnit = units.find((u) => u.id === form.unitId)
  const unitLabel = selectedUnit ? unitText(selectedUnit) : ""
  const locationOptions = [
    { id: "", label: "No location" },
    ...locations.map((l) => ({ id: l.id, label: l.name })),
  ]
  const locationLabel = locations.find((l) => l.id === form.locationId)?.name ?? "No location"

  return (
    <>
      <View style={styles.formRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>Amount bought</Text>
          <TextInput
            testID={tid("qty-input")}
            style={styles.input}
            value={form.qty}
            onChangeText={(qty) => set({ qty })}
            keyboardType="decimal-pad"
            placeholder="0"
            placeholderTextColor="#525252"
          />
        </View>
        <PickerField
          testID={tid("unit-picker")}
          label="Unit"
          value={form.unitId}
          displayValue={unitLabel}
          options={units.map((u) => ({ id: u.id, label: unitText(u) }))}
          onChange={(unitId) => set({ unitId })}
          style={{ flex: 1 }}
        />
      </View>

      <View style={styles.formRow}>
        <PickerField
          testID={tid("location-picker")}
          label="Location"
          value={form.locationId}
          displayValue={locationLabel}
          options={locationOptions}
          onChange={(locationId) => set({ locationId })}
          style={{ flex: 1 }}
        />
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>Price{currency ? ` (${currency})` : ""}</Text>
          <TextInput
            testID={tid("price-input")}
            style={styles.input}
            value={form.price}
            onChangeText={(price) => set({ price })}
            keyboardType="decimal-pad"
            placeholder="(optional)"
            placeholderTextColor="#525252"
          />
        </View>
      </View>

      <View style={styles.formRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>Purchased (YYYY-MM-DD)</Text>
          <TextInput
            testID={tid("purchased-input")}
            style={styles.input}
            value={form.purchasedAt}
            onChangeText={(purchasedAt) => set({ purchasedAt })}
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>Expires (printed, optional)</Text>
          <TextInput
            testID={tid("expires-input")}
            style={styles.input}
            value={form.expiresAt}
            onChangeText={(expiresAt) => set({ expiresAt })}
            placeholder="YYYY-MM-DD"
            placeholderTextColor="#525252"
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleText}>Opened (tick for produce)</Text>
        <Switch
          testID={tid("opened-switch")}
          value={form.opened}
          onValueChange={(opened) => set({ opened })}
          trackColor={{ true: "#0ea5e9" }}
          accessibilityLabel="Opened"
        />
      </View>

      <View>
        <Text style={styles.label}>Notes</Text>
        <TextInput
          testID={tid("notes-input")}
          style={[styles.input, styles.multiline]}
          value={form.notes}
          onChangeText={(notes) => set({ notes })}
          placeholder="(optional)"
          placeholderTextColor="#525252"
          multiline
          numberOfLines={2}
        />
      </View>
    </>
  )
}

function AddForm({
  db,
  userId,
  products,
  ...options
}: FieldOptions & { db: Db; userId: string; products: ProductRow[] }) {
  const [form, setForm] = useState(() => toInventoryForm())
  const [error, setError] = useState<string | null>(null)
  const [scannerOpen, setScannerOpen] = useState(false)

  // Picking a product prefills location and "opened" from the last time it was added.
  const chooseProduct = useCallback(
    (productId: string) => {
      setForm((f) => ({ ...f, productId }))
      void lastDetailsForProduct(db, productId).then((last) => {
        setForm((f) =>
          f.productId === productId
            ? { ...f, locationId: last?.locationId ?? "", opened: last?.opened ?? false }
            : f,
        )
      })
    },
    [db],
  )

  // Default-select the first product + unit on first load so a fresh user
  // doesn't see an empty picker.
  useEffect(() => {
    if (!form.productId && products[0]) chooseProduct(products[0].id)
  }, [products, form.productId, chooseProduct])

  async function submit() {
    const problem = await saveInventory(db, form, { isNew: true, id: randomUUID(), userId })
    setError(problem)
    if (problem) return
    // Keep product, unit, location and opened so logging several in a row is fast.
    setForm((f) => ({
      ...toInventoryForm(),
      productId: f.productId,
      unitId: f.unitId,
      locationId: f.locationId,
      opened: f.opened,
    }))
  }

  const canSubmit = Boolean(form.productId && form.qty)
  const selectedProductName = products.find((p) => p.id === form.productId)?.name ?? ""

  return (
    <View style={styles.form}>
      <View style={styles.formRow}>
        <PickerField
          testID="inventory-product-picker"
          label="Product"
          value={form.productId}
          displayValue={selectedProductName}
          options={products.map((p) => ({ id: p.id, label: p.name }))}
          onChange={chooseProduct}
          style={{ flex: 1 }}
        />
        <Pressable
          testID="inventory-scan-button"
          onPress={() => setScannerOpen(true)}
          accessibilityLabel="Scan a barcode"
          style={({ pressed }) => [styles.scanButton, pressed && styles.buttonDim]}
        >
          <Text style={styles.scanButtonText}>Scan</Text>
        </Pressable>
      </View>

      <InventoryFields form={form} onChange={setForm} testIDPrefix="inventory" {...options} />

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Pressable
        testID="inventory-add-button"
        onPress={submit}
        disabled={!canSubmit}
        style={({ pressed }) => [styles.primaryButton, (!canSubmit || pressed) && styles.buttonDim]}
      >
        <Text style={styles.primaryButtonText}>Add inventory</Text>
      </Pressable>

      <BarcodeScanDialog
        visible={scannerOpen}
        onResolve={(product) => {
          chooseProduct(product.id)
          setScannerOpen(false)
        }}
        onClose={() => setScannerOpen(false)}
      />
    </View>
  )
}

function EditModal({
  db,
  row,
  onClose,
  ...options
}: FieldOptions & { db: Db; row: InventoryListRow; onClose: () => void }) {
  const [form, setForm] = useState(() => toInventoryForm(row))
  const [error, setError] = useState<string | null>(null)

  async function save() {
    const problem = await saveInventory(db, form, {
      isNew: false,
      id: row.id,
      previousOpenedAt: row.opened_at,
      previousLocationId: row.location_id,
    })
    setError(problem)
    if (!problem) onClose()
  }

  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.card} onPress={() => {}}>
          <ScrollView contentContainerStyle={styles.cardBody} keyboardShouldPersistTaps="handled">
            <Text style={styles.cardTitle}>Edit {row.product_name ?? "row"}</Text>

            <InventoryFields form={form} onChange={setForm} {...options} />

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
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  )
}

// RN has no native <select>. This is a Pressable that opens a Modal list of
// options — the smallest-surface stand-in until we adopt a design-system
// Select primitive on mobile.
function PickerField({
  label,
  value,
  displayValue,
  options,
  onChange,
  style,
  testID,
}: {
  label: string
  value: string
  displayValue: string
  options: Array<{ id: string; label: string }>
  onChange: (id: string) => void
  style?: object
  testID?: string
}) {
  const [open, setOpen] = useState(false)
  return (
    <View style={style}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        testID={testID}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.input, styles.pickerTrigger, pressed && styles.buttonDim]}
      >
        <Text style={displayValue ? styles.pickerTriggerText : styles.pickerTriggerPlaceholder}>
          {displayValue || "—"}
        </Text>
        <Text style={styles.pickerChevron}>▾</Text>
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.pickerSheet} onPress={() => {}}>
            <ScrollView contentContainerStyle={{ paddingVertical: 8 }}>
              {options.map((option) => (
                <Pressable
                  key={option.id}
                  onPress={() => {
                    onChange(option.id)
                    setOpen(false)
                  }}
                  style={({ pressed }) => [
                    styles.pickerOption,
                    option.id === value && styles.pickerOptionSelected,
                    pressed && styles.pickerOptionPressed,
                  ]}
                >
                  <Text style={styles.pickerOptionText}>{option.label}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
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
  hint: { color: "#737373", fontSize: 14, marginTop: 8 },
  hintLink: { color: "#0ea5e9" },

  form: {
    backgroundColor: "#171717",
    borderColor: "#262626",
    borderRadius: 10,
    borderWidth: 1,
    gap: 12,
    padding: 14,
  },
  formRow: { flexDirection: "row", gap: 8 },
  label: {
    color: "#a3a3a3",
    fontSize: 12,
    marginBottom: 4,
  },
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
  multiline: { minHeight: 48, textAlignVertical: "top" },

  scanButton: {
    alignItems: "center",
    alignSelf: "flex-end",
    backgroundColor: "transparent",
    borderColor: "#404040",
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  scanButtonText: { color: "#a3a3a3", fontSize: 14, fontWeight: "500" },

  primaryButton: {
    alignItems: "center",
    backgroundColor: "#0ea5e9",
    borderRadius: 8,
    paddingVertical: 12,
  },
  primaryButtonText: { color: "#0a0a0a", fontSize: 15, fontWeight: "600" },
  buttonDim: { opacity: 0.6 },

  pickerTrigger: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  pickerTriggerText: { color: "#e5e5e5", fontSize: 15 },
  pickerTriggerPlaceholder: { color: "#737373", fontSize: 15 },
  pickerChevron: { color: "#737373", fontSize: 12, marginLeft: 8 },
  pickerSheet: {
    backgroundColor: "#171717",
    borderColor: "#262626",
    borderRadius: 12,
    borderWidth: 1,
    maxHeight: "70%",
    width: "100%",
  },
  pickerOption: { paddingHorizontal: 16, paddingVertical: 14 },
  pickerOptionPressed: { backgroundColor: "#262626" },
  pickerOptionSelected: { backgroundColor: "rgba(14,165,233,0.08)" },
  pickerOptionText: { color: "#e5e5e5", fontSize: 15 },

  list: { gap: 8, marginTop: 8 },
  row: {
    backgroundColor: "#171717",
    borderColor: "#262626",
    borderRadius: 10,
    borderWidth: 1,
    gap: 4,
    padding: 14,
  },
  rowTop: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
  rowName: { color: "#e5e5e5", flexShrink: 1, fontSize: 15, fontWeight: "500" },
  rowQty: { color: "#a3a3a3", fontSize: 14 },
  rowFinished: { opacity: 0.7 },
  warning: { color: "#fcd34d", fontSize: 12 },
  useButton: { color: "#38bdf8", fontSize: 13, fontWeight: "600" },
  rowMeta: { color: "#737373", fontSize: 12 },
  rowLocation: { color: "#a3a3a3", fontSize: 12 },
  toggleRow: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
  toggleText: { color: "#d4d4d4", fontSize: 14 },
  error: { color: "#f87171", fontSize: 13 },
  rowActions: { flexDirection: "row", gap: 16, justifyContent: "flex-end", marginTop: 4 },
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
    maxHeight: "90%",
    width: "100%",
  },
  cardBody: { gap: 12, padding: 20 },
  cardTitle: { color: "#e5e5e5", fontSize: 16, fontWeight: "600" },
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
