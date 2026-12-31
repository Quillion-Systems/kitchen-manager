import { fontSizes, mobileFonts, primitives, semantics } from "@kitchen-manager/design-tokens"
import { Check, ChevronDown } from "lucide-react-native"
import { useState } from "react"
import { Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native"
import { ChoicePanel } from "./Pane"

export type SelectOption<T extends string = string> = {
  value: T
  label: string
  note?: string
  disabled?: boolean
}

export type SelectProps<T extends string = string> = {
  value: T | null
  onValueChange: (value: T) => void
  options: SelectOption<T>[]
  placeholder?: string
  disabled?: boolean
  // Heads the list of options.
  title?: string
  accessibilityLabel?: string
  style?: ViewStyle
  testID?: string
}

export function Select<T extends string = string>({
  value,
  onValueChange,
  options,
  placeholder = "Select…",
  disabled,
  title = "Choose one",
  accessibilityLabel,
  style,
  testID,
}: SelectProps<T>) {
  const [open, setOpen] = useState(false)
  const selected = options.find((o) => o.value === value) ?? null

  return (
    <>
      <Pressable
        testID={testID}
        onPress={() => !disabled && setOpen(true)}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityState={{ disabled: !!disabled, expanded: open }}
        accessibilityLabel={accessibilityLabel}
        accessibilityValue={{ text: selected?.label ?? placeholder }}
        style={({ pressed }) => [
          styles.trigger,
          style,
          pressed && !disabled && styles.triggerPressed,
        ]}
      >
        <Text
          numberOfLines={1}
          style={[styles.triggerLabel, !selected && styles.triggerPlaceholder]}
        >
          {selected ? selected.label : placeholder}
        </Text>
        <ChevronDown size={16} color={semantics.foreground} strokeWidth={2} />
      </Pressable>

      {/* A sheet of its own, or a step of the sheet this is in. */}
      <ChoicePanel open={open} title={title} onClose={() => setOpen(false)}>
        <View style={styles.options}>
          {options.map((option) => {
            const isSelected = option.value === value
            return (
              <Pressable
                key={option.value}
                disabled={option.disabled}
                onPress={() => {
                  onValueChange(option.value)
                  setOpen(false)
                }}
                style={({ pressed }) => [
                  styles.option,
                  isSelected && styles.optionSelected,
                  option.disabled && styles.optionDisabled,
                  pressed && !option.disabled && styles.optionPressed,
                ]}
              >
                <Text style={[styles.optionLabel, option.disabled && styles.optionLabelDisabled]}>
                  {option.label}
                </Text>
                {isSelected ? (
                  <Check size={16} color={semantics.primary} strokeWidth={2.5} />
                ) : option.note ? (
                  <Text style={styles.optionNote}>{option.note}</Text>
                ) : null}
              </Pressable>
            )
          })}
        </View>
      </ChoicePanel>
    </>
  )
}

const styles = StyleSheet.create({
  option: {
    alignItems: "center",
    borderRadius: 14,
    flexDirection: "row",
    height: 44,
    justifyContent: "space-between",
    paddingHorizontal: 12,
  },
  optionDisabled: { opacity: 1 },
  optionLabel: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: 15,
  },
  optionLabelDisabled: { color: semantics.mutedForeground },
  optionNote: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.xs,
  },
  optionPressed: { backgroundColor: primitives.cream[100] },
  optionSelected: { backgroundColor: semantics.soft },
  options: { gap: 2, marginHorizontal: -8 },
  trigger: {
    alignItems: "center",
    backgroundColor: semantics.inputBackground,
    borderColor: semantics.input,
    borderRadius: 16,
    borderWidth: 1.5,
    flexDirection: "row",
    gap: 8,
    height: 52,
    justifyContent: "space-between",
    paddingHorizontal: 16,
  },
  triggerLabel: {
    color: semantics.foreground,
    flexShrink: 1,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.base,
  },
  triggerPlaceholder: { color: semantics.mutedForeground },
  triggerPressed: { borderColor: semantics.primary },
})
