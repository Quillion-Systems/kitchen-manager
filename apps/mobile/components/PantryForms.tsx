import { fontSizes, mobileFonts, semantics } from "@kitchen-manager/design-tokens"
import { Plus } from "lucide-react-native"
import { type ReactNode, useRef, useState } from "react"
import { Keyboard, StyleSheet, Text, View } from "react-native"
import { Accordion } from "./Accordion"
import { Button } from "./Button"
import { Chip } from "./Chip"
import { DateField } from "./DateField"
import { Field } from "./Field"
import { FormSheet } from "./FormSheet"
import { filledUnits, type ProductDraft, ProductForm, type ProductFormSection } from "./ProductForm"
import { ProductImage } from "./ProductImage"
import {
  amountText,
  byExpiry,
  expiryOf,
  nameKey,
  type PantryItem,
  type PantryLot,
  quantitySteps,
  sameName,
  totalText,
  unitWord,
} from "./pantryItems"
import { QuantityField } from "./QuantityField"
import { Radio } from "./Radio"
import { Match } from "./SearchBar"
import { Select } from "./Select"
import { Suggestion, Suggestions } from "./Suggestions"
import { TagSelect } from "./TagSelect"

// RN mirror of apps/web/src/components/pantry-forms.tsx — the forms behind the
// pantry's buttons: add something, use some, correct one purchase, and edit the
// item itself. Render one while it's needed, inside a Presence, so it can leave
// the way it came. They only collect answers; the caller saves them.

// ─── Shared fields ──────────────────────────────────────────────────────────

const Labelled = ({ label, children }: { label: string; children: ReactNode }) => (
  <View style={styles.field}>
    <Text style={styles.label}>{label}</Text>
    {children}
  </View>
)

function AmountField({
  quantity,
  unit,
  onChange,
  min,
  max,
}: {
  quantity: number
  unit: string
  onChange: (quantity: number) => void
  min?: number
  max?: number
}) {
  return (
    <QuantityField
      label="How much"
      value={quantity}
      onChange={onChange}
      format={(n) => amountText(n, unit)}
      unit={(n) => unitWord(n, unit)}
      {...quantitySteps(unit)}
      min={min}
      max={max}
    />
  )
}

// Where it's kept and the date printed on it.
function PlaceAndDate({
  place,
  expiresOn,
  places,
  today,
  usualDays,
  onChange,
}: {
  place: string
  expiresOn: string | null
  places: ReadonlyArray<string>
  today: string
  usualDays?: number | null
  onChange: (change: { place?: string; expiresOn?: string | null }) => void
}) {
  return (
    <>
      <Labelled label="Where is it kept?">
        <Select
          title="Where is it kept?"
          accessibilityLabel="Where is it kept?"
          value={place}
          onValueChange={(next) => onChange({ place: next })}
          options={places.map((name) => ({ value: name, label: name }))}
        />
      </Labelled>
      <View style={styles.field}>
        <DateField
          label="Best before (optional)"
          title="Best before"
          today={today}
          value={expiresOn}
          onChange={(date) => onChange({ expiresOn: date })}
        />
        {/* Always there, so the form keeps its height. */}
        <Text style={styles.hint}>
          {usualDays && !expiresOn
            ? `If you leave the date blank, we'll use the usual ${usualDays} days.`
            : "It's printed on the package."}
        </Text>
      </View>
    </>
  )
}

// ─── Add ────────────────────────────────────────────────────────────────────

export type NewStock = Omit<PantryLot, "id"> & {
  // The item it's more of, or null for a new one.
  itemId: string | null
  name: string
  brand: string
  tags: string[]
}

export type AddStockFormProps = {
  items: ReadonlyArray<PantryItem>
  // What the name starts as: a search that found nothing, or a scanned product.
  name?: string
  // The item it's for, when that's known already.
  itemId?: string
  places: ReadonlyArray<string>
  tagOptions: ReadonlyArray<string>
  today: string
  // Adding a new item, how it usually comes. Eggs aren't bought by the pack.
  defaultsFor?: (name: string) => { unit: string; place: string } | undefined
  // The units it can be counted in, for an item they have (its id) or a new one
  // (null). Leave out to keep the unit from the last purchase, with no choice.
  unitsFor?: (itemId: string | null) => ReadonlyArray<string>
  onAdd: (stock: NewStock) => void
  onClose: () => void
}

// Weights start at a common package; anything else at one.
const firstQuantity = (unit: string) => (unit === "g" || unit === "ml" ? 500 : 1)

// One form for more of something and for something new. Typing finds what the
// household has had before; picking it fills in the rest.
export function AddStockForm({
  items,
  name: startName = "",
  itemId,
  places,
  tagOptions,
  today,
  defaultsFor,
  unitsFor,
  onAdd,
  onClose,
}: AddStockFormProps) {
  // One item with this name is taken as that item. With several (two brands)
  // the person picks.
  const match = (text: string, picked?: string) => {
    const same = sameName(items, text)
    return items.find((item) => item.id === picked) ?? (same.length === 1 ? same[0] : undefined)
  }
  // The date starts blank: it's on the package, and a guess would be wrong.
  const fill = (item?: PantryItem, text = "") => {
    const usual = item?.usual ??
      item?.lots[0] ??
      defaultsFor?.(text) ?? { unit: "pack", place: places[0] ?? "" }
    // A unit it can't be counted in gives way to "each", or the first it can.
    const choices = unitsFor?.(item?.id ?? null)
    const unit =
      !choices || choices.includes(usual.unit)
        ? usual.unit
        : choices.includes("each")
          ? "each"
          : (choices[0] ?? usual.unit)
    return {
      unit,
      place: usual.place,
      expiresOn: null as string | null,
      quantity: firstQuantity(unit),
    }
  }

  const [first] = useState(() => match(startName, itemId))
  const [id, setId] = useState(itemId)
  const [name, setName] = useState(first?.name ?? startName)
  const [nameless, setNameless] = useState(false)
  const [picking, setPicking] = useState(!itemId && sameName(items, startName).length > 1)
  // Another brand of something they already have is an item of its own.
  const [other, setOther] = useState(false)
  const [brand, setBrand] = useState(first?.brand ?? "")
  const [tags, setTags] = useState<string[]>([...(first?.tags ?? [])])
  const [more, setMore] = useState<string | null>(null)
  const [clash, setClash] = useState(false)
  const [form, setForm] = useState(() => fill(first, startName))

  const plain = match(name, id)
  const twin = nameKey(brand)
    ? sameName(items, name).find((item) => nameKey(item.brand) === nameKey(brand))
    : undefined
  const known = twin ?? (other || (nameKey(brand) && nameKey(plain?.brand)) ? undefined : plain)
  const query = name.trim().toLowerCase()
  const isNew = !sameName(items, query).length

  const place = (item: PantryItem) => {
    const own = item.name.toLowerCase()
    return own.startsWith(query) ? 0 : own.includes(` ${query}`) ? 1 : 2
  }
  const found = query
    ? items
        .filter(
          (item) =>
            sameName([item], query).length ||
            [item.name, item.brand].some((text) => text?.toLowerCase().includes(query)),
        )
        .sort((a, b) => place(a) - place(b) || a.name.localeCompare(b.name))
        .slice(0, 4)
    : []

  function pick(item?: PantryItem) {
    setId(item?.id)
    if (item) setName(item.name)
    setForm(fill(item, name.trim()))
    setBrand(item?.brand ?? "")
    setTags([...(item?.tags ?? [])])
    setOther(false)
    setClash(false)
    setPicking(false)
  }
  function another() {
    // It's bought and kept the same way.
    const like = sameName(items, query)[0]
    pick()
    setForm(fill(like))
    setOther(true)
    setMore("more")
  }
  // Moving on without picking: an exact name counts as picked, anything else is
  // a new item.
  function leave() {
    if (!picking) return
    if (known || form.unit !== "pack") pick(known)
    else setPicking(false)
  }
  // The keyboard would cover the rest of the form.
  const select = (run: () => void) => () => {
    run()
    Keyboard.dismiss()
  }

  function submit() {
    const text = name.trim()
    if (!text) return setNameless(true)
    const add = (item?: PantryItem) =>
      onAdd({
        ...form,
        itemId: item?.id ?? null,
        name: item?.name ?? text,
        brand: brand.trim(),
        tags,
      })
    // The same name again needs a brand to tell them apart.
    if (!known && !isNew && (other || nameKey(brand))) {
      if (nameKey(brand)) return add()
      setMore("more")
      return setClash(true)
    }
    // Two brands share this name, so ask which one.
    if (!known && !isNew) return setPicking(true)
    // Typed in full but not picked: fill in its details first, to check them.
    if (picking && known) pick(known)
    else add(known)
  }

  return (
    <FormSheet title="Add to pantry" submitLabel="Add" onClose={onClose} onSubmit={submit}>
      {/* Above the fields after it, so its suggestions cover them. */}
      <View style={styles.name}>
        <Field
          label="What is it?"
          autoFocus={!startName && !itemId}
          autoCorrect={false}
          returnKeyType="done"
          value={name}
          error={nameless ? "Say what it is." : undefined}
          onChangeText={(next) => {
            if (known || other) {
              setBrand("")
              setTags([])
            }
            setName(next)
            setNameless(false)
            setId(undefined)
            setOther(false)
            setClash(false)
            setPicking(true)
          }}
          onBlur={leave}
          leftSlot={
            known && !picking ? (
              <ProductImage
                src={known.imageUrl}
                tags={known.tags}
                isNonFood={known.isNonFood}
                size={28}
              />
            ) : undefined
          }
        />
        <Suggestions
          label={found.length ? "You've had these before" : "New to your pantry"}
          open={picking && !!query}
        >
          {found.map((item) => (
            <Suggestion
              key={item.id}
              onSelect={select(() => pick(item))}
              media={
                <ProductImage
                  src={item.imageUrl}
                  tags={item.tags}
                  isNonFood={item.isNonFood}
                  size={36}
                />
              }
              under={item.brand}
              detail={item.lots.length ? `${totalText(item)} at home` : "Out"}
            >
              <Match text={item.name} query={name.trim()} />
            </Suggestion>
          ))}
          <Suggestion
            strong
            onSelect={select(isNew ? () => pick() : another)}
            media={
              <View style={styles.plus}>
                <Plus size={16} color={semantics.accentForeground} />
              </View>
            }
          >
            {isNew ? `Add “${name.trim()}” as a new item` : "Add a different brand"}
          </Suggestion>
        </Suggestions>
        {nameless ? null : (
          <Text style={styles.hint}>
            {picking && query
              ? " "
              : known
                ? "You've had this before. We filled in the usual place."
                : "Pick one you've had or type a new one."}
          </Text>
        )}
      </View>
      <Labelled label="How much?">
        <AmountField
          quantity={form.quantity}
          unit={form.unit}
          onChange={(quantity) => setForm({ ...form, quantity })}
        />
        {unitsFor ? (
          <Select
            title="Counted in"
            accessibilityLabel="Unit"
            value={form.unit}
            onValueChange={(unit) => setForm({ ...form, unit, quantity: firstQuantity(unit) })}
            options={unitsFor(known?.id ?? null).map((word) => ({ value: word, label: word }))}
          />
        ) : null}
      </Labelled>
      <PlaceAndDate
        place={form.place}
        expiresOn={form.expiresOn}
        places={places}
        today={today}
        usualDays={known?.shelfLifeDays}
        onChange={(change) => setForm({ ...form, ...change })}
      />
      <Accordion
        numbered={false}
        openId={more}
        onOpenChange={setMore}
        items={[
          {
            id: "more",
            title: "Brand and tags",
            meta: more ? undefined : brand || undefined,
            content: (
              <View style={styles.more}>
                <Field
                  label="Brand (optional)"
                  autoCorrect={false}
                  value={brand}
                  onChangeText={(next) => {
                    setBrand(next)
                    setClash(false)
                  }}
                  error={
                    clash
                      ? `You already have ${name.trim()}. Add a brand to tell them apart.`
                      : undefined
                  }
                />
                <TagSelect
                  label="Tags (optional)"
                  value={tags}
                  onChange={setTags}
                  options={tagOptions}
                />
              </View>
            ),
          },
        ]}
      />
    </FormSheet>
  )
}

// ─── Use some ───────────────────────────────────────────────────────────────

export type UseStockFormProps = {
  item: PantryItem
  // The purchase to start on. Left out, the one that expires first.
  lotId?: string
  today: string
  onUse: (lot: PantryLot, quantity: number) => void
  onClose: () => void
}

const firstUse = (lot?: PantryLot) =>
  Math.min(lot?.unit === "g" || lot?.unit === "ml" ? 200 : 1, lot?.quantity ?? 1)

export function UseStockForm({ item, lotId, today, onUse, onClose }: UseStockFormProps) {
  const lots = [...item.lots].sort(byExpiry)
  const start = lots.find((lot) => lot.id === lotId) ?? lots[0]
  const [id, setId] = useState(start?.id)
  const [quantity, setQuantity] = useState(() => firstUse(start))
  // The last of it can go while the sheet is on its way out.
  const last = useRef(start)
  const lot = lots.find((each) => each.id === id) ?? last.current
  last.current = lot
  if (!lot) return null

  const { fine } = quantitySteps(lot.unit)
  const half = Math.max(fine, Math.round(lot.quantity / 2 / fine) * fine)
  const label = (each: PantryLot) =>
    [amountText(each.quantity, each.unit), each.place, expiryOf(each.expiresOn, today)?.date]
      .filter(Boolean)
      .join(" · ")
  return (
    <FormSheet
      title={`Use ${item.name}`}
      description={lots.length > 1 ? "Starts with the one to use first." : label(lot)}
      submitLabel={
        quantity >= lot.quantity ? "Use it all" : `Use ${amountText(quantity, lot.unit)}`
      }
      onClose={onClose}
      onSubmit={() => onUse(lot, quantity)}
    >
      {lots.length > 1 ? (
        <Radio
          value={lot.id}
          options={lots.map((each) => ({ value: each.id, label: label(each) }))}
          onValueChange={(next) => {
            setId(next)
            setQuantity(firstUse(lots.find((each) => each.id === next)))
          }}
        />
      ) : null}
      <AmountField quantity={quantity} unit={lot.unit} onChange={setQuantity} max={lot.quantity} />
      {half < lot.quantity ? (
        <View style={styles.chips}>
          {[
            { label: "Half", amount: half },
            { label: "All of it", amount: lot.quantity },
          ].map(({ label: part, amount }) => (
            <Chip key={part} selected={quantity === amount} onToggle={() => setQuantity(amount)}>
              {part}
            </Chip>
          ))}
        </View>
      ) : null}
    </FormSheet>
  )
}

// ─── Correct one purchase ───────────────────────────────────────────────────

export type EditLotFormProps = {
  item: PantryItem
  lot: PantryLot
  places: ReadonlyArray<string>
  today: string
  // A quantity of 0 means it's gone.
  onSave: (lot: PantryLot) => void
  // Goes on to the item's own form.
  onEditItem?: () => void
  onClose: () => void
}

export function EditLotForm({
  item,
  lot,
  places,
  today,
  onSave,
  onEditItem,
  onClose,
}: EditLotFormProps) {
  const [form, setForm] = useState(lot)
  return (
    <FormSheet
      title={`Edit ${item.name}`}
      submitLabel="Save"
      onClose={onClose}
      onSubmit={() => onSave(form)}
    >
      <Labelled label="How much?">
        <AmountField
          quantity={form.quantity}
          unit={form.unit}
          min={0}
          onChange={(quantity) => setForm({ ...form, quantity })}
        />
      </Labelled>
      <PlaceAndDate
        place={form.place}
        expiresOn={form.expiresOn}
        places={places}
        today={today}
        onChange={(change) => setForm({ ...form, ...change })}
      />
      {onEditItem ? (
        <View style={styles.link}>
          <Button variant="ghost" size="sm" onPress={onEditItem}>
            Edit name, brand and tags
          </Button>
        </View>
      ) : null}
    </FormSheet>
  )
}

// ─── Edit the item ──────────────────────────────────────────────────────────

export type EditItemFormProps = {
  // What it's called now, to spot a name another item has.
  item: Pick<PantryItem, "id" | "name" | "brand">
  items: ReadonlyArray<PantryItem>
  // Everything known about it; see `nutrientDraft` for the nutrition.
  draft: ProductDraft
  tagOptions: ReadonlyArray<string>
  // Opens at one of the folded sections.
  section?: ProductFormSection
  onSave: (draft: ProductDraft) => void
  onClose: () => void
}

export function EditItemForm({
  item,
  items,
  draft: start,
  tagOptions,
  section,
  onSave,
  onClose,
}: EditItemFormProps) {
  const [draft, setDraft] = useState(start)
  const [open, setOpen] = useState<ProductFormSection | null>(section ?? null)
  const [tried, setTried] = useState(false)
  // The same name is a duplicate unless it's clearly another brand.
  const moved =
    nameKey(draft.name) !== nameKey(item.name) || nameKey(draft.brand) !== nameKey(item.brand)
  const twin =
    moved &&
    sameName(items, draft.name).some(
      (other) =>
        other.id !== item.id &&
        (!nameKey(draft.brand) || nameKey(other.brand) === nameKey(draft.brand)),
    )
  const nameless = draft.units.some((row) => row.amount.trim() && !row.name.trim())

  function submit() {
    setTried(true)
    if (twin || !draft.name.trim()) return
    if (nameless) return setOpen("units")
    onSave({
      ...draft,
      name: draft.name.trim(),
      brand: draft.brand.trim(),
      units: filledUnits(draft.units),
    })
  }
  return (
    <FormSheet title="Edit item" submitLabel="Save" onClose={onClose} onSubmit={submit}>
      <ProductForm
        value={draft}
        onChange={setDraft}
        tagOptions={tagOptions}
        open={open}
        onOpenChange={setOpen}
        errors={{
          name: twin
            ? "You already have this saved. Add a brand to tell them apart."
            : tried && !draft.name.trim()
              ? "Give it a name."
              : undefined,
          units: tried && nameless ? "Say what this is an amount of, like jar or cup." : undefined,
        }}
      />
    </FormSheet>
  )
}

const styles = StyleSheet.create({
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "center" },
  field: { gap: 8 },
  hint: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
  },
  label: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansMedium,
    fontSize: fontSizes.sm,
  },
  link: { alignItems: "flex-start", marginLeft: -12 },
  more: { gap: 16 },
  // No gap: the suggestions sit between the field and its hint.
  name: { gap: 4, zIndex: 10 },
  plus: {
    alignItems: "center",
    backgroundColor: semantics.accent,
    borderRadius: 9,
    height: 36,
    justifyContent: "center",
    width: 36,
  },
})
