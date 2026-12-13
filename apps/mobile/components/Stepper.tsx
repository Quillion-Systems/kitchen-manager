import { Minus, Plus } from "lucide-react-native"
import { StyleSheet, View, type ViewStyle } from "react-native"
import { IconButton, iconButtonIconColor } from "./IconButton"

// A minus / plus button pair for nudging a whole number. It does not show the
// value itself: pair it with a label that does (a form row, a fact tile). Both
// buttons need accessible labels since they're icon-only.
export type StepperProps = {
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  step?: number
  decrementLabel: string
  incrementLabel: string
  style?: ViewStyle
}

export function Stepper({
  value,
  onChange,
  min = 1,
  max = 99,
  step = 1,
  decrementLabel,
  incrementLabel,
  style,
}: StepperProps) {
  const color = iconButtonIconColor.white
  return (
    <View style={[styles.row, style]}>
      <IconButton
        variant="white"
        size="sm"
        accessibilityLabel={decrementLabel}
        disabled={value <= min}
        onPress={() => onChange(Math.max(min, value - step))}
      >
        <Minus size={16} color={color} strokeWidth={2.5} />
      </IconButton>
      <IconButton
        variant="white"
        size="sm"
        accessibilityLabel={incrementLabel}
        disabled={value >= max}
        onPress={() => onChange(Math.min(max, value + step))}
      >
        <Plus size={16} color={color} strokeWidth={2.5} />
      </IconButton>
    </View>
  )
}

const styles = StyleSheet.create({
  row: { alignItems: "center", flexDirection: "row", gap: 4 },
})
