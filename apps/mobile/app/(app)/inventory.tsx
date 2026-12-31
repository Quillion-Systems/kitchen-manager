import { semantics } from "@kitchen-manager/design-tokens"
import {
  type Added,
  AMOUNT_EVENTS_QUERY,
  addStock,
  type ConversionRowData,
  deleteInventory,
  deleteProduct,
  editLot,
  GRAPH_CONVERSIONS_QUERY,
  GRAPH_UNITS_QUERY,
  type GraphConversion,
  type GraphUnit,
  HOUSEHOLD_QUERY,
  type HouseholdRow,
  INVENTORY_LIST_QUERY,
  type InventoryListRow,
  LOCATIONS_QUERY,
  type LocationRow,
  logUse,
  markOpened,
  NO_PLACE,
  PANTRY_PRODUCTS_QUERY,
  type PantryProductRow,
  PRODUCT_CONVERSIONS_QUERY,
  PRODUCT_HISTORY_QUERY,
  PRODUCT_PLAN_QUERY,
  PRODUCT_RECIPES_QUERY,
  PRODUCTS_QUERY,
  type ProductHistoryRow,
  type ProductPlanRow,
  type ProductRecipeRow,
  type ProductRow,
  pantryItems,
  planDate,
  removeEvent,
  saveProductDraft,
  TAG_LINKS_QUERY,
  TAGS_QUERY,
  type TagLinkRow,
  type TagRow,
  tagsByItem,
  toProductDraft,
  UNIT_WORDS_QUERY,
  type UnitWord,
  undoAddStock,
  unitWordsFor,
  withAmountLeft,
} from "@kitchen-manager/powersync"
import { usePowerSync, useQuery as usePowerSyncQuery } from "@powersync/react"
import { router, useLocalSearchParams } from "expo-router"
import { Check, Sparkles, Trash2 } from "lucide-react-native"
import { type ComponentProps, useState } from "react"
import { ScrollView, StyleSheet, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { ActionBar } from "../../components/ActionSlot"
import { BarcodeScanDialog } from "../../components/BarcodeScanDialog"
import { Button } from "../../components/Button"
import { Dialog } from "../../components/Dialog"
import { Drawer } from "../../components/Drawer"
import { usePhone } from "../../components/layout"
import { Presence } from "../../components/motion"
import {
  AddStockForm,
  EditItemForm,
  EditLotForm,
  type NewStock,
  UseStockForm,
} from "../../components/PantryForms"
import { PantryView } from "../../components/PantryView"
import { ProductDetail } from "../../components/ProductDetail"
import type { ProductDraft, ProductFormSection } from "../../components/ProductForm"
import type { StockLot } from "../../components/ProductStock"
import {
  addDaysTo,
  amountText,
  type PantryItem,
  type PantryLot,
} from "../../components/pantryItems"
import { useBackButton } from "../../components/Sheet"
import { Toast } from "../../components/Toast"
import { ToastArea } from "../../components/ToastArea"
import { useSession } from "../../lib/auth-client"
import { productDetail } from "../../lib/pantry-detail"

// The Pantry: John's PantryView, ProductDetail and pantry forms, wired to the
// local PowerSync database. Every product is one row, in stock or out. Phones
// open an item as a page of its own; tablets open it in a Drawer beside the
// list. ?item=<product id> opens that product (the meal plan links here).
// Mirrors apps/web/src/routes/_app/inventory.tsx.

type Form =
  | { kind: "add"; name: string; itemId?: string }
  | { kind: "use"; id: string; lotId?: string }
  | { kind: "lot"; id: string; lot: PantryLot }
  | { kind: "item"; id: string; section?: ProductFormSection }
type Message = { id: number; text: string; undo?: () => unknown }

export default function Pantry() {
  const db = usePowerSync()
  const phone = usePhone()
  const insets = useSafeAreaInsets()
  const { data: session } = useSession()
  const today = planDate()
  const { item: itemParam } = useLocalSearchParams<{ item?: string }>()
  const openId = itemParam || null
  const setOpenId = (id: string | null) => router.setParams({ item: id ?? undefined })

  const { data: products, isLoading } = usePowerSyncQuery<PantryProductRow>(PANTRY_PRODUCTS_QUERY)
  const { data: productRows } = usePowerSyncQuery<ProductRow>(PRODUCTS_QUERY)
  const { data: rows } = usePowerSyncQuery<InventoryListRow>(INVENTORY_LIST_QUERY)
  const { data: events } = usePowerSyncQuery(AMOUNT_EVENTS_QUERY)
  const { data: graphUnits } = usePowerSyncQuery<GraphUnit>(GRAPH_UNITS_QUERY)
  const { data: graphConversions } = usePowerSyncQuery<GraphConversion>(GRAPH_CONVERSIONS_QUERY)
  const { data: links } = usePowerSyncQuery<TagLinkRow>(TAG_LINKS_QUERY)
  const { data: tags } = usePowerSyncQuery<TagRow>(TAGS_QUERY)
  const { data: locations } = usePowerSyncQuery<LocationRow>(LOCATIONS_QUERY)
  const { data: units } = usePowerSyncQuery<UnitWord>(UNIT_WORDS_QUERY)
  const { data: households } = usePowerSyncQuery<HouseholdRow>(HOUSEHOLD_QUERY)

  const withLeft = withAmountLeft(
    rows,
    events as Parameters<typeof withAmountLeft>[1],
    graphUnits,
    graphConversions,
  )
  const items: PantryItem[] = pantryItems(products, withLeft, tagsByItem(links))
  const lotRows = new Map(withLeft.map(({ row, amount }) => [row.id, { row, left: amount.left }]))
  const places = [...locations.map((l) => l.name), NO_PLACE]
  const tagOptions = tags.map((t) => t.name)

  const [form, setForm] = useState<Form | null>(null)
  const [message, setMessage] = useState<Message | null>(null)
  const [scanning, setScanning] = useState(false)
  const [deleting, setDeleting] = useState<PantryItem | null>(null)
  const [listing, setListing] = useState(false)
  const say = (text: string, undo?: Message["undo"]) => setMessage({ id: Date.now(), text, undo })

  const open = items.find((item) => item.id === openId)
  const subject = form && "id" in form ? items.find((item) => item.id === form.id) : undefined
  const unitId = (productId: string | null, word: string) =>
    unitWordsFor(units, productId).find((u) => u.word === word)?.id ?? ""

  // On phones the back button leaves the item's page for the list.
  useBackButton(phone && !!open && !form, () => setOpenId(null))

  async function add({ itemId, name, brand, tags, quantity, unit, place, expiresOn }: NewStock) {
    const known = items.find((item) => item.id === itemId)
    // A blank date means the usual shelf life, when the product has one.
    const days = known?.shelfLifeDays
    const result = await addStock(
      db,
      {
        itemId,
        name,
        brand,
        tags,
        quantity,
        unitId: unitId(itemId, unit),
        place,
        expiresOn: expiresOn ?? (days ? addDaysTo(today, days) : null),
      },
      session?.user.id ?? "",
    )
    if ("problem" in result) return say(result.problem)
    setForm(null)
    const where = place === NO_PLACE ? "" : ` to the ${place.toLowerCase()}`
    say(`${name} added${where}`, () => undoAddStock(db, result as Added))
  }

  async function use(item: PantryItem, lot: PantryLot, quantity: number) {
    const row = lotRows.get(lot.id)?.row
    if (!row) return
    const eventId = await logUse(db, row, quantity)
    setForm(null)
    const last = item.lots.length === 1 && quantity >= lot.quantity
    say(
      last
        ? `That was the last of the ${item.name.toLowerCase()}`
        : `Used ${amountText(quantity, lot.unit)} of ${item.name}`,
      () => removeEvent(db, eventId),
    )
  }

  async function saveLot(item: PantryItem, lot: PantryLot) {
    const found = lotRows.get(lot.id)
    if (!found) return
    const problem = await editLot(db, found.row, found.left, lot)
    if (problem) return say(problem)
    setForm(null)
    say(`${item.name} updated`)
  }

  async function removeLot(item: PantryItem, lot: PantryLot) {
    await deleteInventory(db, lot.id)
    say(`Deleted ${amountText(lot.quantity, lot.unit)} of ${item.name}`)
  }

  async function removeItem(item: PantryItem) {
    setDeleting(null)
    if (openId === item.id) setOpenId(null)
    await deleteProduct(db, item.id)
    say(`${item.name} deleted`)
  }

  const close = () => setForm(null)
  const lotOf = (item: PantryItem, { id }: StockLot) =>
    item.lots.find((lot) => lot.id === id) as PantryLot

  const detail = open ? (
    <ItemDetail
      key={open.id}
      item={open}
      product={productRows.find((p) => p.id === open.id)}
      lots={new Map([...lotRows].map(([id, { row }]) => [id, row]))}
      currency={households[0]?.currency ?? null}
      today={today}
      units={units}
      layout={phone ? "responsive" : "compact"}
      onUse={() => setForm({ kind: "use", id: open.id })}
      onAddStock={() => setForm({ kind: "add", name: open.name, itemId: open.id })}
      onAddToList={() => setListing(true)}
      onEdit={(section) => setForm({ kind: "item", id: open.id, section })}
      onEditLot={(lot) => setForm({ kind: "lot", id: open.id, lot: lotOf(open, lot) })}
      onMarkOpened={(lot) => markOpened(db, lot.id)}
      // The product page asks first by itself.
      onDelete={() => removeItem(open)}
      onOpenRecipe={(recipe) => router.push(`/recipes/${recipe.id}`)}
      onOpenPlanDay={(date) => router.push({ pathname: "/meal-plan", params: { date } })}
      lotSwipe={(each) => {
        const lot = lotOf(open, each)
        return {
          start: [
            {
              label: "Used up",
              icon: Check,
              tone: "go",
              removes: true,
              onSelect: () => use(open, lot, lot.quantity),
            },
          ],
          end: [
            {
              label: "Delete",
              icon: Trash2,
              tone: "delete",
              removes: true,
              onSelect: () => removeLot(open, lot),
            },
          ],
        }
      }}
    />
  ) : null

  const shared = { places, today, onClose: close }
  const page = phone && !!open
  return (
    <View style={styles.root}>
      {/* On phones an item is a page of its own. The list stays mounted, so
          its search and filters are still there on the way back. */}
      {page ? (
        <ActionBar
          bar={(slot) => (
            <View style={styles.bar}>
              <Button variant="soft" size="sm" onPress={() => setOpenId(null)}>
                ← Pantry
              </Button>
              <View style={styles.slot}>{slot}</View>
            </View>
          )}
        >
          <ScrollView
            contentContainerStyle={[styles.page, { paddingBottom: 32 + insets.bottom }]}
            keyboardShouldPersistTaps="handled"
          >
            {detail}
          </ScrollView>
        </ActionBar>
      ) : null}
      <View style={[styles.list, page && styles.hidden]}>
        <PantryView
          items={items}
          today={today}
          loading={isLoading}
          selectedId={phone ? null : openId}
          onOpen={(item) => setOpenId(item.id)}
          onCloseItem={() => setOpenId(null)}
          onAdd={({ name, item }) => setForm({ kind: "add", name, itemId: item?.id })}
          onScan={() => setScanning(true)}
          onUse={(item) => setForm({ kind: "use", id: item.id })}
          onAddToList={() => setListing(true)}
          onEdit={(item) => setForm({ kind: "item", id: item.id })}
          onDelete={(item) => setDeleting(item)}
        />
      </View>
      <Drawer open={!phone && !!open} label={open?.name ?? ""} onClose={() => setOpenId(null)}>
        {detail}
      </Drawer>

      {/* One form at a time. Presence lets each leave before the next comes. */}
      <Presence>
        {form?.kind === "add" ? (
          <AddStockForm
            key="add"
            {...shared}
            items={items}
            name={form.name}
            itemId={form.itemId}
            tagOptions={tagOptions}
            unitsFor={(itemId) => unitWordsFor(units, itemId).map((u) => u.word)}
            onAdd={add}
          />
        ) : form?.kind === "use" && subject ? (
          <UseStockForm
            key="use"
            {...shared}
            item={subject}
            lotId={form.lotId}
            onUse={(lot, quantity) => use(subject, lot, quantity)}
          />
        ) : form?.kind === "lot" && subject ? (
          <EditLotForm
            key="lot"
            {...shared}
            item={subject}
            lot={form.lot}
            onEditItem={() => setForm({ kind: "item", id: subject.id })}
            onSave={(lot) =>
              lot.quantity === 0 ? use(subject, form.lot, form.lot.quantity) : saveLot(subject, lot)
            }
          />
        ) : form?.kind === "item" && subject ? (
          <EditItem
            key="item"
            item={subject}
            items={items}
            product={productRows.find((p) => p.id === subject.id)}
            brand={products.find((p) => p.id === subject.id)?.brand_name ?? null}
            units={units}
            tagOptions={tagOptions}
            section={form.section}
            onClose={close}
            onSaved={(name) => {
              close()
              say(`${name} updated`)
            }}
            onProblem={say}
          />
        ) : null}
      </Presence>

      <BarcodeScanDialog
        visible={scanning}
        onResolve={(product) => {
          setScanning(false)
          setForm({ kind: "add", name: product.name, itemId: product.id })
        }}
        onClose={() => setScanning(false)}
      />

      <Dialog
        open={!!deleting}
        mode="modal"
        title={`Delete ${deleting?.name ?? ""}?`}
        description="Its stock and history go too. Recipes and meal plans that use it keep its name."
        confirmLabel="Delete"
        confirmTone="destructive"
        onConfirm={() => deleting && removeItem(deleting)}
        onCancel={() => setDeleting(null)}
        onClose={() => setDeleting(null)}
      />
      <Dialog
        open={listing}
        mode="modal"
        title="Shopping list isn't ready yet"
        description="Adding to a shopping list is coming. For now, this button is a reminder that it's on the way."
        confirmLabel="Got it"
        cancelLabel={null}
        onConfirm={() => setListing(false)}
        onClose={() => setListing(false)}
      />

      <ToastArea>
        {message ? (
          <Toast
            key={message.id}
            icon={<Sparkles size={16} color={semantics.accent} />}
            message={message.text}
            duration={5000}
            onDismiss={() => setMessage((now) => (now === message ? null : now))}
            action={
              message.undo
                ? {
                    label: "Undo",
                    onPress: () => {
                      message.undo?.()
                      setMessage(null)
                    },
                  }
                : undefined
            }
          />
        ) : null}
      </ToastArea>
    </View>
  )
}

// One product's page. Queries what only it needs.
function ItemDetail({
  item,
  product,
  lots,
  currency,
  today,
  units,
  onOpenPlanDay,
  ...actions
}: {
  item: PantryItem
  product: ProductRow | undefined
  lots: Map<string, InventoryListRow>
  currency: string | null
  today: string
  units: UnitWord[]
  onOpenPlanDay: (date: string) => void
} & Pick<
  ComponentProps<typeof ProductDetail>,
  | "layout"
  | "onUse"
  | "onAddStock"
  | "onAddToList"
  | "onEdit"
  | "onEditLot"
  | "onMarkOpened"
  | "onDelete"
  | "onOpenRecipe"
  | "lotSwipe"
>) {
  const { data: history } = usePowerSyncQuery<ProductHistoryRow>(PRODUCT_HISTORY_QUERY, [item.id])
  const { data: recipes } = usePowerSyncQuery<ProductRecipeRow>(PRODUCT_RECIPES_QUERY, [item.id])
  const { data: plan } = usePowerSyncQuery<ProductPlanRow>(PRODUCT_PLAN_QUERY, [item.id, today])
  const { data: conversions } = usePowerSyncQuery<ConversionRowData>(PRODUCT_CONVERSIONS_QUERY, [
    item.id,
  ])
  const unitName = units.find((u) => u.id === product?.nutrition_unit_id)?.word
  return (
    <ProductDetail
      showImage
      product={productDetail({
        item,
        product,
        lots,
        currency,
        today,
        unitName,
        history,
        recipes,
        plan,
        conversions,
      })}
      onOpenPlanEntry={(entry) => {
        const date = plan.find((e) => e.id === entry.id)?.date
        if (date) onOpenPlanDay(date)
      }}
      {...actions}
    />
  )
}

// The edit form, with the product's units loaded.
function EditItem({
  item,
  items,
  product,
  brand,
  units,
  tagOptions,
  section,
  onClose,
  onSaved,
  onProblem,
}: {
  item: PantryItem
  items: PantryItem[]
  product: ProductRow | undefined
  brand: string | null
  units: UnitWord[]
  tagOptions: string[]
  section?: ProductFormSection
  onClose: () => void
  onSaved: (name: string) => void
  onProblem: (problem: string) => void
}) {
  const db = usePowerSync()
  const { data: conversions, isLoading } = usePowerSyncQuery<ConversionRowData>(
    PRODUCT_CONVERSIONS_QUERY,
    [item.id],
  )
  if (isLoading) return null
  const unitName = units.find((u) => u.id === product?.nutrition_unit_id)?.word
  return (
    <EditItemForm
      item={item}
      items={items}
      draft={
        toProductDraft(
          { name: item.name, brand_name: brand },
          product,
          [...item.tags],
          conversions,
          unitName,
        ) as ProductDraft
      }
      tagOptions={tagOptions}
      section={section}
      onClose={onClose}
      onSave={async (draft) => {
        const problem = await saveProductDraft(db, item.id, product, draft, conversions, units)
        if (problem) onProblem(problem)
        else onSaved(draft.name)
      }}
    />
  )
}

const styles = StyleSheet.create({
  bar: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    justifyContent: "space-between",
    paddingBottom: 12,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  hidden: { display: "none" },
  list: { flex: 1 },
  page: { paddingHorizontal: 16 },
  root: { backgroundColor: semantics.background, flex: 1 },
  slot: { flexDirection: "row", gap: 8 },
})
