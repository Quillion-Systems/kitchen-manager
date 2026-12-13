import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { Button } from "./button"
import { PickerSheet } from "./picker-sheet"

const LOCATION_OPTIONS = [
  { value: "fridge", label: "Fridge", note: "Main shelf" },
  { value: "freezer", label: "Freezer", note: "Top drawer" },
  { value: "pantry", label: "Dry pantry", note: "Staples" },
  { value: "spices", label: "Spice rack", note: "Cabinet" },
]

const meta: Meta<typeof PickerSheet> = {
  title: "Primitives/PickerSheet",
  component: PickerSheet,
}

export default meta
type Story = StoryObj<typeof PickerSheet>

export const StorageLocationSheet: Story = {
  render: () => {
    const [location, setLocation] = useState("fridge")
    return (
      <div className="flex max-w-sm flex-col gap-4 rounded-3xl bg-primary p-6">
        <div className="text-xs uppercase tracking-[0.06em] text-forest-400">Picker sheet</div>
        <p className="text-sm text-soft">
          On mobile, pantry storage and unit pickers open as a bottom sheet with 56px rows.
        </p>
        <PickerSheet
          title="Store item in"
          options={LOCATION_OPTIONS}
          value={location}
          onValueChange={setLocation}
        />
      </div>
    )
  },
}

export const ModalTrigger: Story = {
  render: () => {
    const [location, setLocation] = useState("pantry")
    const [open, setOpen] = useState(false)
    const current = LOCATION_OPTIONS.find((o) => o.value === location)
    return (
      <div>
        <Button variant="secondary" onClick={() => setOpen(true)}>
          Location: {current?.label}
        </Button>
        <PickerSheet
          mode="modal"
          open={open}
          title="Store item in"
          options={LOCATION_OPTIONS}
          value={location}
          onValueChange={setLocation}
          onClose={() => setOpen(false)}
        />
      </div>
    )
  },
}
