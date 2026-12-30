import { CalendarDays } from "lucide-react-native"
import { useState } from "react"
import type { ViewStyle } from "react-native"
import { Button } from "./Button"
import { Calendar } from "./Calendar"
import { ChoiceField } from "./ChoiceField"
import { ChoicePanel } from "./Pane"

// RN mirror of apps/web/src/components/date-field.tsx — a date on its own, like a
// best before. Opens our own calendar, so it looks the same on every device.
export type DateFieldProps = {
  label: string
  // Names the calendar: "Best before".
  title?: string
  value: string | null
  onChange: (date: string | null) => void
  placeholder?: string
  today?: string
  style?: ViewStyle
}

export const formatDate = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    year: "numeric",
  })

export function DateField({
  label,
  title = label,
  value,
  onChange,
  placeholder = "Add a date",
  today,
  style,
}: DateFieldProps) {
  const [open, setOpen] = useState(false)
  const pick = (date: string | null) => {
    onChange(date)
    setOpen(false)
  }
  return (
    <>
      <ChoiceField
        label={label}
        value={value && formatDate(value)}
        placeholder={placeholder}
        icon={CalendarDays}
        open={open}
        onPress={() => setOpen(true)}
        style={style}
      />
      <ChoicePanel open={open} title={title} onClose={() => setOpen(false)}>
        <Calendar value={value} today={today} onSelect={pick} />
        {value ? (
          <Button variant="white" onPress={() => pick(null)}>
            Remove the date
          </Button>
        ) : null}
      </ChoicePanel>
    </>
  )
}
