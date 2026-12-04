import type { Meta, StoryObj } from "@storybook/react-vite"
import { type PantryRow, PantryTable, PantryTableHeader, PantryTableRow } from "./pantry-table"

const meta: Meta<typeof PantryTable> = {
  title: "Primitives/PantryTable",
  component: PantryTable,
  parameters: { layout: "padded" },
}
export default meta

type Story = StoryObj<typeof PantryTable>

// Data matches the Dashboard C design file row-for-row — "Pantry at a glance"
// shows these eight items on the "By expiry" sort.
const ROWS: PantryRow[] = [
  {
    id: "spinach",
    initial: "Sp",
    name: "Baby spinach",
    location: "Fridge",
    qty: "150 g",
    expires: "Today",
    status: { label: "Use today", tone: "danger" },
    action: { label: "Find recipes" },
  },
  {
    id: "cream",
    initial: "Dc",
    name: "Double cream",
    location: "Fridge",
    qty: "200 ml",
    expires: "Tomorrow",
    status: { label: "Use tomorrow", tone: "danger" },
    action: { label: "Find recipes" },
  },
  {
    id: "leeks",
    initial: "Le",
    name: "Leeks",
    location: "Crisper",
    qty: "2 ea",
    expires: "Fri 9 Oct",
    status: { label: "3 days", tone: "soft" },
    action: { label: "Find recipes" },
  },
  {
    id: "yogurt",
    initial: "Yo",
    name: "Greek yogurt",
    location: "Fridge",
    qty: "350 g",
    expires: "Sat 10 Oct",
    status: { label: "3 days", tone: "soft" },
    action: { label: "Find recipes" },
  },
  {
    id: "oatmilk",
    initial: "Om",
    name: "Oat milk",
    location: "Cupboard",
    qty: "1 ea",
    expires: "Mar 2027",
    status: { label: "Low stock", tone: "warning" },
    action: { label: "Add to list" },
  },
  {
    id: "eggs",
    initial: "Eg",
    name: "Eggs",
    location: "Fridge",
    qty: "2 ea",
    expires: "21 Oct",
    status: { label: "Low stock", tone: "warning" },
    action: { label: "Add to list" },
  },
  {
    id: "squash",
    initial: "Bs",
    name: "Butternut squash",
    location: "Cupboard",
    qty: "1 ea",
    expires: "28 Oct",
    status: { label: "Fresh", tone: "success" },
    action: { label: "Find recipes" },
  },
  {
    id: "pastry",
    initial: "Pa",
    name: "Puff pastry",
    location: "Freezer",
    qty: "1 sheet",
    expires: "Jan 2027",
    status: { label: "Fresh", tone: "success" },
    action: { label: "Find recipes" },
  },
]

// The full table as rendered on the Dashboard C page, with all status tones
// and both action affordances present.
export const Default: Story = {
  args: { rows: ROWS },
}

// Just the header strip — useful for confirming column widths + typography.
export const HeaderOnly: Story = {
  render: () => (
    <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
      <div className="min-w-[940px]">
        <PantryTableHeader />
      </div>
    </div>
  ),
}

// One row per status tone, so every colour variant is visible without
// scrolling the full table. Tones map to the Badge component's variants:
//   danger  → rust-300 bg       (Use today / Use tomorrow)
//   warning → amber-300 bg      (Low stock)
//   soft    → forest-200 bg     (3 days, soon-expiring)
//   success → lime accent bg    (Fresh)
//   neutral → cream-200 bg      (unclassified / fallback)
export const StatusTones: Story = {
  render: () => (
    <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
      <div className="min-w-[940px]">
        <PantryTableHeader />
        {ROWS.filter((r) => ["spinach", "leeks", "oatmilk", "squash"].includes(r.id)).map(
          (row, i) => (
            <PantryTableRow key={row.id} row={row} divider={i > 0} />
          ),
        )}
        <PantryTableRow
          row={{
            id: "unknown",
            initial: "Un",
            name: "Something new",
            location: "Pantry",
            qty: "—",
            expires: "—",
            status: { label: "Unclassified", tone: "neutral" },
          }}
          divider
        />
      </div>
    </div>
  ),
}

// Row-only — useful for assembling custom table bodies (grouped sections,
// loading placeholders, empty state).
export const SingleRow: Story = {
  render: () => (
    <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
      <div className="min-w-[940px]">
        {ROWS[0] ? <PantryTableRow row={ROWS[0]} divider={false} /> : null}
      </div>
    </div>
  ),
}
