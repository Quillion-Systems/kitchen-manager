import {
  type MealSlotRow,
  moveItem,
  type Plan,
  type PlanEntryForm,
  type PlanEntryRow,
} from "@kitchen-manager/powersync"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { expect, fn, screen, waitFor, within } from "storybook/test"
import { AppNav } from "./app-nav"
import {
  SAMPLE_CHOICES,
  SAMPLE_FULL_WEEK,
  SAMPLE_HOUSEHOLD,
  SAMPLE_PERSONAL,
  SAMPLE_SLOTS,
  SAMPLE_TODAY,
  sampleEntry,
} from "./meal-plan-samples"
import { type MealPlanMode, MealPlanView, useMealPlanMode } from "./meal-plan-view"
import { MealSlotSettings } from "./meal-slot-settings"
import { Toast } from "./toast"

const NAV_ITEMS = [
  { key: "home", label: "Home" },
  { key: "inventory", label: "Pantry" },
  { key: "products", label: "Products" },
  { key: "recipes", label: "Recipes" },
  { key: "meal-plan", label: "Meal plan" },
]

type PageProps = {
  view: MealPlanMode
  date: string
  entries: PlanEntryRow[]
  slots: MealSlotRow[]
  // Whether the household has a second person, and so a Personal plan.
  shared: boolean
  loading: boolean
  onOpenEntry: (entry: PlanEntryRow) => void
}

// The name a saved form shows under.
function nameOf(form: PlanEntryForm) {
  if (form.kind === "recipe") {
    return SAMPLE_CHOICES.recipes.find((r) => r.id === form.recipeId)?.title ?? ""
  }
  if (form.kind === "product") {
    return SAMPLE_CHOICES.products.find((p) => p.id === form.productId)?.name ?? ""
  }
  return form.text.trim()
}

// The whole page, keeping its data in memory so everything on it works.
function Page(props: PageProps) {
  const [view, setView] = useState(props.view)
  const [date, setDate] = useState(props.date)
  const [plan, setPlan] = useState<Plan>("household")
  const [slots, setSlots] = useState(props.slots)
  const [plans, setPlans] = useState({ household: props.entries, personal: SAMPLE_PERSONAL })
  const [editingSlots, setEditingSlots] = useState(false)
  const [toast, setToast] = useState<{ message: string; undo: () => void } | null>(null)
  const entries = plans[plan]

  function change(next: PlanEntryRow[], message: string) {
    setPlans({ ...plans, [plan]: next })
    setToast({ message, undo: () => setPlans(plans) })
  }
  const toastNode = toast ? (
    <Toast
      message={toast.message}
      action={{
        label: "Undo",
        onPress: () => {
          toast.undo()
          setToast(null)
        },
      }}
    />
  ) : null

  return (
    <AppNav
      items={NAV_ITEMS}
      activeKey="meal-plan"
      user={{ email: "maya@example.com", name: "Maya" }}
    >
      {editingSlots ? (
        <MealSlotSettings
          slots={slots}
          sharedHousehold={props.shared}
          onBack={() => setEditingSlots(false)}
          onRename={(slot, name) =>
            setSlots(slots.map((s) => (s.id === slot.id ? { ...s, name } : s)))
          }
          onMove={(all, index, delta) => setSlots(moveItem(all, index, delta))}
          onAdd={(name) => setSlots([...slots, { id: name, name, position: slots.length }])}
          onRemove={(slot) => {
            setSlots(slots.filter((s) => s.id !== slot.id))
            setToast({ message: `Removed ${slot.name}`, undo: () => setSlots(slots) })
          }}
          toast={toastNode}
        />
      ) : (
        <MealPlanView
          {...SAMPLE_CHOICES}
          view={view}
          onViewChange={setView}
          date={date}
          today={SAMPLE_TODAY}
          onDateChange={setDate}
          plan={props.shared ? plan : undefined}
          onPlanChange={setPlan}
          entries={entries}
          slots={slots}
          loading={props.loading}
          onAdd={(place, form) => {
            const name = nameOf(form)
            const added = sampleEntry(place.date, place.slot?.id ?? null, name, {
              id: `new-${entries.length}`,
              servings: form.kind === "recipe" ? Number(form.servings) : null,
              amount: form.amount ? Number(form.amount) : null,
              unit_label: form.unitId,
            })
            change([...entries, added], `Added ${name}`)
          }}
          onMove={(group, index, delta) => {
            const moved = moveItem(group, index, delta)
            const ids = new Set(group.map((entry) => entry.id))
            setPlans({ ...plans, [plan]: [...entries.filter((e) => !ids.has(e.id)), ...moved] })
          }}
          onRemove={(entry) =>
            change(
              entries.filter((e) => e.id !== entry.id),
              `Removed ${entry.display_name}`,
            )
          }
          onOpenEntry={props.onOpenEntry}
          onEditSlots={() => {
            setEditingSlots(true)
            setToast(null)
          }}
          toast={toastNode}
        />
      )}
    </AppNav>
  )
}

const meta: Meta<typeof Page> = {
  title: "Layouts/MealPlanView",
  component: Page,
  parameters: { layout: "fullscreen" },
  args: {
    view: "day",
    date: SAMPLE_TODAY,
    entries: SAMPLE_HOUSEHOLD,
    slots: SAMPLE_SLOTS,
    shared: true,
    loading: false,
    onOpenEntry: fn(),
  },
}
export default meta

type Story = StoryObj<typeof Page>

// Resize the canvas to see the phone and tablet layouts.
export const Day: Story = {}

export const Week: Story = { args: { view: "week" } }

export const FullWeek: Story = { args: { view: "week", entries: SAMPLE_FULL_WEEK } }

export const NothingPlanned: Story = { args: { entries: [] } }

export const NothingPlannedWeek: Story = { args: { view: "week", entries: [] } }

// One person has one plan, so there are no tabs.
export const OnePersonHousehold: Story = {
  args: { shared: false },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("tab")).toBeNull()
  },
}

// Without slots, a day is one plain list.
export const NoSlots: Story = {
  args: { slots: [] },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("heading", { name: "Other" })).toBeNull()
    await expect(canvas.getByRole("heading", { name: "Planned" })).toBeVisible()
  },
}

// The recipe is gone, so its entry is plain text.
export const RecipeGone: Story = {
  args: { date: "2027-01-02" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No longer in your recipes")).toBeVisible()
    await expect(canvas.queryByRole("button", { name: "Grandma's stew" })).toBeNull()
  },
}

// A picture that won't load gives way to the icon.
export const BrokenPicture: Story = {
  args: {
    entries: [
      sampleEntry(SAMPLE_TODAY, "dinner", "Tomato pasta", { image_url: "data:image/png;base64,x" }),
    ],
  },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelector("section img")).toBeNull())
  },
}

export const Loading: Story = { args: { loading: true } }

// ─── Interaction tests ──────────────────────────────────────────────────────

// The week's board and its list are both on the page, one of them hidden.
const shown = (text: string) => screen.getAllByText(text).find((el) => el.checkVisibility())

export const SwitchViews: Story = {
  play: async ({ canvas, userEvent, step }) => {
    await step("Week shows the whole week", async () => {
      await userEvent.click(canvas.getByRole("radio", { name: "Week" }))
      await expect(canvas.getByRole("button", { name: "Open Thu, Dec 31" })).toBeVisible()
    })
    await step("Opening a day goes to Day view", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Open Thu, Dec 31" }))
      await expect(canvas.getByRole("radio", { name: "Day" })).toBeChecked()
      await expect(canvas.getByText("Sheet-pan salmon", { selector: "li *" })).toBeVisible()
    })
  },
}

export const MoveBetweenWeeks: Story = {
  args: { view: "week" },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.queryByRole("button", { name: "This week" })).toBeNull()
    await userEvent.click(canvas.getByRole("button", { name: "Next week" }))
    await expect(shown("Tomato pasta")).toBeDefined()
    await userEvent.click(canvas.getByRole("button", { name: "This week" }))
    await expect(canvas.getByRole("button", { name: "Open Wed, Dec 30" })).toBeVisible()
  },
}

export const PersonalPlan: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("tab", { name: "Personal" }))
    await expect(canvas.getByText("Lunch with Priya")).toBeVisible()
    await expect(canvas.queryByText("Granola")).toBeNull()
  },
}

export const AddRecipe: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Add to Snack, today" }))
    const sheet = within(await screen.findByRole("dialog", { name: "Add to Snack" }))
    await userEvent.type(sheet.getByRole("searchbox"), "lentil")
    await userEvent.click(sheet.getByRole("button", { name: /Lentil soup/ }))
    // Starts from the recipe's own number.
    await expect(sheet.getByText("6")).toBeVisible()
    await userEvent.click(sheet.getByRole("button", { name: "Fewer servings" }))
    await userEvent.click(sheet.getByRole("button", { name: "Add to Snack" }))

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    const snack = within(canvas.getByRole("region", { name: "Snack" }))
    await expect(snack.getByText("Lentil soup")).toBeVisible()
    await expect(snack.getByText("5 servings")).toBeVisible()
  },
}

export const AddProductWithAmount: Story = {
  args: { view: "week" },
  play: async ({ canvas, userEvent, step }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Add to Fri, Jan 1" }))
    const sheet = within(await screen.findByRole("dialog", { name: "Add to plan" }))
    await step("Suggests the first empty meal", async () => {
      await expect(sheet.getByRole("button", { name: "Breakfast" })).toHaveAttribute(
        "aria-pressed",
        "true",
      )
      await userEvent.click(sheet.getByRole("button", { name: "Lunch" }))
    })
    await userEvent.click(sheet.getByRole("radio", { name: "Product" }))
    await userEvent.click(sheet.getByRole("button", { name: "Eggs" }))
    await step("Refuses an amount that isn't a number", async () => {
      const amount = sheet.getByLabelText("Amount (optional)")
      await userEvent.type(amount, "lots")
      await userEvent.click(sheet.getByRole("button", { name: "Add to Lunch" }))
      await expect(sheet.getByRole("alert")).toBeVisible()
      await userEvent.clear(amount)
      await userEvent.type(amount, "3")
    })
    await userEvent.click(sheet.getByLabelText("Unit"))
    await userEvent.click(sheet.getByRole("option", { name: "cup" }))
    await userEvent.click(sheet.getByRole("button", { name: "Add to Lunch" }))
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    await expect(shown("Eggs")).toBeDefined()
  },
}

// Nothing matches the search, so it can go on the plan as a note.
export const AddNoteFromSearch: Story = {
  args: { entries: [] },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Add something else" }))
    const sheet = within(await screen.findByRole("dialog", { name: "Add to Other" }))
    await userEvent.type(sheet.getByRole("searchbox"), "Pizza night")
    await userEvent.click(sheet.getByRole("button", { name: "Add it as a note" }))
    await expect(sheet.getByLabelText("Note")).toHaveValue("Pizza night")
    await userEvent.click(sheet.getByRole("button", { name: "Add to Other" }))
    const other = within(await canvas.findByRole("region", { name: "Other" }))
    await expect(other.getByText("Pizza night")).toBeVisible()
  },
}

export const ReorderAndRemove: Story = {
  play: async ({ canvas, userEvent, step }) => {
    const breakfast = within(canvas.getByRole("region", { name: "Breakfast" }))
    const names = () =>
      breakfast.getAllByRole("listitem").map((li) => li.textContent?.match(/Greek|Granola/)?.[0])
    await step("Move down", async () => {
      await userEvent.click(breakfast.getByRole("button", { name: "Options for Greek yogurt" }))
      await expect(breakfast.getByRole("menuitem", { name: "Move up" })).toBeDisabled()
      await userEvent.click(breakfast.getByRole("menuitem", { name: "Move down" }))
      await expect(names()).toEqual(["Granola", "Greek"])
    })
    await step("Remove, then undo", async () => {
      await userEvent.click(breakfast.getByRole("button", { name: "Options for Granola" }))
      await userEvent.click(breakfast.getByRole("menuitem", { name: "Remove" }))
      await expect(names()).toEqual(["Greek"])
      await userEvent.click(canvas.getByRole("button", { name: "Undo" }))
      await expect(names()).toEqual(["Granola", "Greek"])
    })
  },
}

export const OpenRecipe: Story = {
  play: async ({ args, canvas, userEvent }) => {
    const dinner = within(canvas.getByRole("region", { name: "Dinner" }))
    await userEvent.click(dinner.getByRole("button", { name: "Chicken tikka masala" }))
    await expect(args.onOpenEntry).toHaveBeenCalledOnce()
  },
}

// Entries of a removed slot move to Other.
export const RemoveSlot: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Edit meal slots" }))
    await userEvent.click(canvas.getByRole("button", { name: "Remove Breakfast" }))
    // AppNav has a Meal plan button too; the way back is the one in the page.
    await userEvent.click(
      within(canvas.getByRole("main")).getByRole("button", { name: "Meal plan" }),
    )
    await expect(canvas.queryByRole("region", { name: "Breakfast" })).toBeNull()
    await expect(
      within(canvas.getByRole("region", { name: "Other" })).getByText("Granola"),
    ).toBeVisible()
  },
}

// The last view used comes back the next time.
export const RemembersView: Story = {
  render: () => {
    const [view, setView] = useMealPlanMode()
    return (
      <button type="button" onClick={() => setView(view === "day" ? "week" : "day")}>
        {view}
      </button>
    )
  },
  beforeEach: () => {
    localStorage.setItem("meal-plan-view", "week")
    return () => localStorage.removeItem("meal-plan-view")
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "week" }))
    await expect(localStorage.getItem("meal-plan-view")).toBe("day")
  },
}
