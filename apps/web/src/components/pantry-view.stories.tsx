import type { Meta, StoryObj } from "@storybook/react-vite"
import { ArrowLeft, Check, Trash2 } from "lucide-react"
import { AnimatePresence } from "motion/react"
import { useState } from "react"
import { expect, fn, screen, waitFor, within } from "storybook/test"
import { ActionBar } from "./action-slot"
import { AppNav, DEFAULT_MAIN_NAV_ITEMS } from "./app-nav"
import { Button } from "./button"
import { Drawer } from "./drawer"
import {
  AddStockForm,
  EditItemForm,
  EditLotForm,
  type NewStock,
  UseStockForm,
} from "./pantry-forms"
import { amountText, type PantryItem, type PantryLot, sameName } from "./pantry-items"
import {
  PANTRY_TODAY,
  PLACES,
  SAMPLE_LONG_PANTRY,
  SAMPLE_PANTRY,
  sampleDetail,
  TAGS,
} from "./pantry-samples"
import { PantryView } from "./pantry-view"
import { ProductDetail } from "./product-detail"
import { nutrientDraft, type ProductDraft, type ProductFormSection } from "./product-form"
import type { StockLot } from "./product-stock"
import { usePhone } from "./swipe-row"
import { Toast } from "./toast"
import { ToastArea } from "./toast-area"
import { Tooltips } from "./tooltips"

// The whole Pantry page inside the app's navigation, keeping its data in memory
// so everything on it works: find, filter, sort, add, use, edit, delete, undo.
// Resize the canvas to switch between phone and desktop.

type Form =
  | { kind: "add"; name: string; itemId?: string }
  | { kind: "use"; id: string }
  | { kind: "lot"; id: string; lot: PantryLot }
  | { kind: "item"; id: string; section?: ProductFormSection }

const STAPLES: Record<string, { unit: string; place: string }> = {
  Milk: { unit: "carton", place: "Fridge" },
  Eggs: { unit: "egg", place: "Fridge" },
  Bread: { unit: "loaf", place: "Counter" },
  Rice: { unit: "bag", place: "Cupboard" },
  Butter: { unit: "stick", place: "Fridge" },
}

function draftOf(item: PantryItem): ProductDraft {
  const detail = sampleDetail(item)
  return {
    name: item.name,
    brand: item.brand ?? "",
    tags: [...item.tags],
    isNonFood: !!item.isNonFood,
    units: [{ id: "u0", name: item.lots[0]?.unit ?? "", amount: "", unit: "g" }],
    shelfLifeDays: String(item.shelfLifeDays ?? ""),
    openedShelfLifeDays: "",
    basis: detail.nutrition?.basis ?? "g",
    servingSize: String(detail.nutrition?.servingSize ?? ""),
    nutrients: nutrientDraft(detail.nutrition),
  }
}

type PageProps = {
  items: ReadonlyArray<PantryItem>
  loading: boolean
  onScan: () => void
}

function Page({ items: start, loading, onScan }: PageProps) {
  const phone = usePhone()
  const [items, setItems] = useState(start)
  const [openId, setOpenId] = useState<string | null>(null)
  const [form, setForm] = useState<Form | null>(null)
  const [toast, setToast] = useState<{ id: number; text: string; undo?: () => void } | null>(null)
  const open = items.find((item) => item.id === openId)
  const subject = form && "id" in form ? items.find((item) => item.id === form.id) : undefined

  function save(next: ReadonlyArray<PantryItem>, text: string) {
    setItems(next)
    setForm(null)
    setToast({ id: Date.now(), text, undo: () => setItems(items) })
  }
  const withLots = (item: PantryItem, lots: ReadonlyArray<PantryLot>) =>
    items.map((each) => (each.id === item.id ? { ...each, lots } : each))

  function use(item: PantryItem, lot: PantryLot, quantity: number) {
    const left = Math.round((lot.quantity - quantity) * 100) / 100
    const lots = item.lots.flatMap((each) =>
      each.id === lot.id ? (left > 0 ? [{ ...each, quantity: left }] : []) : [each],
    )
    save(
      withLots(item, lots),
      lots.length
        ? `Used ${amountText(quantity, lot.unit)} of ${item.name}`
        : `That was the last of the ${item.name.toLowerCase()}`,
    )
  }
  function removeLot(item: PantryItem, lot: PantryLot) {
    const lots = item.lots.filter((each) => each.id !== lot.id)
    save(withLots(item, lots), `${item.name} deleted from the ${lot.place.toLowerCase()}`)
  }
  function add({ itemId, name, brand, tags, ...lot }: NewStock) {
    const fresh = { ...lot, id: `lot-${Date.now()}` }
    const had = items.find((item) => item.id === itemId)
    save(
      had
        ? withLots(had, [...had.lots, fresh])
        : [{ id: `item-${Date.now()}`, name, brand, tags, lots: [fresh] }, ...items],
      `${name} added to the ${lot.place.toLowerCase()}`,
    )
  }
  function remove(item: PantryItem) {
    setOpenId(null)
    save(
      items.filter((each) => each.id !== item.id),
      `${item.name} deleted`,
    )
  }
  const list = (item: PantryItem) =>
    setToast({ id: Date.now(), text: `${item.name} is on your shopping list` })
  const close = () => setForm(null)
  const lotOf = (item: PantryItem, { id }: StockLot) =>
    item.lots.find((lot) => lot.id === id) as PantryLot

  const detail = open ? (
    <ProductDetail
      key={open.id}
      showImage
      product={sampleDetail(open)}
      onUse={() => setForm({ kind: "use", id: open.id })}
      onAddStock={() => setForm({ kind: "add", name: open.name, itemId: open.id })}
      onAddToList={() => list(open)}
      onEdit={(section) => setForm({ kind: "item", id: open.id, section })}
      onEditLot={(lot) => setForm({ kind: "lot", id: open.id, lot: lotOf(open, lot) })}
      onDelete={() => remove(open)}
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

  const shared = { places: PLACES, today: PANTRY_TODAY, onClose: close }
  return (
    <>
      <AppNav
        items={DEFAULT_MAIN_NAV_ITEMS}
        activeKey="inventory"
        user={{ email: "maya@example.com", name: "Maya" }}
      >
        {/* On phones an item is a page of its own. The list stays mounted. */}
        {phone && open ? (
          <ActionBar
            bar={(slot) => (
              <div className="flex items-center justify-between gap-2 pb-5">
                <Button variant="soft" size="sm" className="h-11" onClick={() => setOpenId(null)}>
                  <ArrowLeft aria-hidden="true" className="size-4" />
                  Pantry
                </Button>
                <div className="flex gap-2">{slot}</div>
              </div>
            )}
          >
            {detail}
          </ActionBar>
        ) : null}
        <div hidden={phone && !!open}>
          <PantryView
            items={items}
            today={PANTRY_TODAY}
            loading={loading}
            selectedId={phone ? null : openId}
            onOpen={(item) => setOpenId(item.id)}
            onAdd={({ name, item }) => setForm({ kind: "add", name, itemId: item?.id })}
            onScan={onScan}
            onUse={(item) => setForm({ kind: "use", id: item.id })}
            onAddToList={list}
            onEdit={(item) => setForm({ kind: "item", id: item.id })}
            onDelete={remove}
          />
        </div>
      </AppNav>
      <Drawer open={!phone && !!open} label={open?.name ?? ""} onClose={() => setOpenId(null)}>
        {detail}
      </Drawer>
      <AnimatePresence>
        {form?.kind === "add" ? (
          <AddStockForm
            key="add"
            {...shared}
            items={items}
            name={form.name}
            itemId={form.itemId}
            tagOptions={TAGS}
            defaultsFor={(name) => STAPLES[name]}
            onAdd={add}
          />
        ) : null}
        {form?.kind === "use" && subject ? (
          <UseStockForm
            key="use"
            {...shared}
            item={subject}
            onUse={(lot, quantity) => use(subject, lot, quantity)}
          />
        ) : null}
        {form?.kind === "lot" && subject ? (
          <EditLotForm
            key="lot"
            {...shared}
            item={subject}
            lot={form.lot}
            onEditItem={() => setForm({ kind: "item", id: subject.id })}
            onSave={(lot) =>
              lot.quantity === 0
                ? use(subject, form.lot, form.lot.quantity)
                : save(
                    withLots(
                      subject,
                      subject.lots.map((each) => (each.id === lot.id ? lot : each)),
                    ),
                    `${subject.name} updated`,
                  )
            }
          />
        ) : null}
        {form?.kind === "item" && subject ? (
          <EditItemForm
            key="item"
            item={subject}
            items={items}
            draft={draftOf(subject)}
            tagOptions={TAGS}
            section={form.section}
            onClose={close}
            onSave={({ name, brand, tags, isNonFood, shelfLifeDays }) =>
              save(
                items.map((each) =>
                  each.id === subject.id
                    ? {
                        ...each,
                        name,
                        brand,
                        tags,
                        isNonFood,
                        shelfLifeDays: Number(shelfLifeDays) || null,
                      }
                    : each,
                ),
                `${name} updated`,
              )
            }
          />
        ) : null}
      </AnimatePresence>
      <ToastArea>
        {toast ? (
          <Toast
            key={toast.id}
            icon="✱"
            message={toast.text}
            duration={4000}
            onDismiss={() => setToast((now) => (now === toast ? null : now))}
            action={
              toast.undo
                ? {
                    label: "Undo",
                    onPress: () => {
                      toast.undo?.()
                      setToast(null)
                    },
                  }
                : undefined
            }
          />
        ) : null}
      </ToastArea>
      <Tooltips />
    </>
  )
}

const meta: Meta<typeof Page> = {
  title: "Layouts/PantryView",
  component: Page,
  parameters: { layout: "fullscreen" },
  args: { items: SAMPLE_PANTRY, loading: false, onScan: fn() },
}
export default meta

type Story = StoryObj<typeof Page>
type Canvas = Parameters<NonNullable<Story["play"]>>[0]["canvas"]

const wide = () => window.matchMedia("(min-width: 48rem)").matches
const rows = (canvas: Canvas) =>
  within(
    canvas.getByRole("region", { name: "Pantry" }).querySelector("[data-results]") as HTMLElement,
  ).getAllByRole("listitem")
const names = (canvas: Canvas) =>
  rows(canvas).map((row) => within(row).getAllByRole("button")[0]?.textContent)
const dialog = async (name: string) => within(await screen.findByRole("dialog", { name }))
const closed = () => waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())

export const Default: Story = {}

// A household that has nothing in it yet.
export const FirstRun: Story = {
  args: { items: [] },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Add Milk" }))
    const form = await dialog("Add to pantry")
    await expect(form.getByLabelText("What is it?")).toHaveValue("Milk")
    await userEvent.click(form.getByRole("button", { name: "Add" }))
    // The form says it too, until it has left.
    await closed()
    await expect(await canvas.findByText("1 carton")).toBeVisible()
  },
}

export const LongList: Story = { args: { items: SAMPLE_LONG_PANTRY } }

export const Loading: Story = { args: { loading: true } }

// ─── Interaction tests ──────────────────────────────────────────────────────

export const FindAndSort: Story = {
  play: async ({ canvas, userEvent, step }) => {
    const box = canvas.getByRole("searchbox")
    await step("what to use first leads, and what's out comes last", async () => {
      await expect(names(canvas)[0]).toContain("Sourdough loaf")
      await expect(rows(canvas).at(-1)).toHaveTextContent("Out")
    })
    await step("search finds names, brands and tags", async () => {
      await userEvent.type(box, "pasta")
      await waitFor(() => expect(rows(canvas)).toHaveLength(2))
      await userEvent.clear(box)
    })
    await step("titles sort, and reverse on a second press", async () => {
      const title = canvas.queryByRole("button", { name: /^Item/ })
      if (!title) return
      await userEvent.click(title)
      await waitFor(() => expect(names(canvas)[0]).toContain("Baby spinach"))
      await userEvent.click(title)
      await waitFor(() => expect(names(canvas)[0]).toContain("Vanilla ice cream"))
    })
    await step("nothing found can be added", async () => {
      await userEvent.type(box, "saffron")
      await expect(canvas.getByText(/Nothing matches “saffron”/)).toBeVisible()
      await userEvent.click(canvas.getByRole("button", { name: "Add saffron" }))
      const form = await dialog("Add to pantry")
      await expect(form.getByLabelText("What is it?")).toHaveValue("saffron")
    })
  },
}

export const FilterByPlace: Story = {
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas
      .getAllByRole("button", { name: "Filter and sort" })
      .find((el) => el.checkVisibility()) as HTMLElement
    await userEvent.click(trigger)
    const panel = await dialog("Filter and sort")
    await userEvent.click(panel.getByRole("checkbox", { name: "Out" }))
    await waitFor(() => expect(rows(canvas)).toHaveLength(3))
    await userEvent.click(panel.getByRole("button", { name: "Show 3 items" }))
    await closed()
    await userEvent.click(canvas.getByRole("button", { name: "Remove Out filter" }))
    await waitFor(() => expect(rows(canvas)).toHaveLength(SAMPLE_PANTRY.length))
  },
}

// Something they've had before fills in the rest, so there's only one of it.
export const AddMoreOfSomething: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Add food" }))
    const form = await dialog("Add to pantry")
    await userEvent.type(form.getByLabelText("What is it?"), "egg")
    await userEvent.click(await screen.findByRole("option", { name: /Eggs/ }))
    await expect(form.getByLabelText("What is it?")).toHaveValue("Eggs")
    await expect(form.getByText(/usual 21 days/)).toBeVisible()
    await userEvent.click(form.getByRole("button", { name: "Add" }))
    await closed()
    await expect(sameName(SAMPLE_PANTRY, "egg")).toHaveLength(1)
    await waitFor(() => expect(canvas.getAllByText("Eggs")).toHaveLength(1))
    await expect(canvas.getByText("1 egg")).toBeVisible()
  },
}

export const DeleteAndUndo: Story = {
  play: async ({ canvas, userEvent }) => {
    if (!wide()) return
    await userEvent.click(canvas.getByRole("button", { name: "Delete Flour" }))
    await waitFor(() => expect(canvas.queryByText("Flour")).toBeNull())
    await userEvent.click(await screen.findByRole("button", { name: "Undo" }))
    await expect(await canvas.findByText("Flour")).toBeVisible()
  },
}

// The drawer leaves the list in reach: another row switches what it shows.
export const OpenAndUse: Story = {
  play: async ({ canvas, userEvent, step }) => {
    if (!wide()) return
    await userEvent.click(canvas.getByRole("button", { name: /^Penne/ }))
    await dialog("Penne")
    await userEvent.click(canvas.getByRole("button", { name: /^Oat milk/ }))
    const drawer = await dialog("Oat milk")
    await step("use some", async () => {
      await userEvent.click(drawer.getByRole("button", { name: /^Use/ }))
      const form = await dialog("Use Oat milk")
      await userEvent.click(form.getByRole("button", { name: "Use 1 carton" }))
      await waitFor(() => expect(screen.queryByRole("dialog", { name: "Use Oat milk" })).toBeNull())
      await expect((await drawer.findAllByText("1 carton"))[0]).toBeVisible()
    })
    await userEvent.keyboard("{Escape}")
    await closed()
  },
}
