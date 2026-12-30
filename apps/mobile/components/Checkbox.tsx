import { fontSizes, mobileFonts, semantics } from "@kitchen-manager/design-tokens"
import { Check } from "lucide-react-native"
import type { ReactNode } from "react"
import { Animated, Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native"
import { useToggle } from "./motion"

export type CheckboxProps = {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  disabled?: boolean
  children?: ReactNode
  accessibilityLabel?: string
  style?: ViewStyle
  testID?: string
}

export function Checkbox({
  checked,
  onCheckedChange,
  disabled,
  children,
  accessibilityLabel,
  style,
  testID,
}: CheckboxProps) {
  const on = useToggle(checked)
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled }}
      accessibilityLabel={
        accessibilityLabel ?? (typeof children === "string" ? children : undefined)
      }
      disabled={disabled}
      onPress={() => onCheckedChange(!checked)}
      style={[styles.row, disabled && styles.disabled, style]}
      testID={testID}
    >
      <View style={[styles.box, checked ? styles.boxChecked : styles.boxUnchecked]}>
        <Animated.View
          style={{
            opacity: on,
            transform: [{ scale: on.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }],
          }}
        >
          <Check size={14} color={semantics.accent} strokeWidth={3} />
        </Animated.View>
      </View>
      {children ? (
        typeof children === "string" ? (
          <Text style={styles.label}>{children}</Text>
        ) : (
          children
        )
      ) : null}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  row: { alignItems: "center", flexDirection: "row", gap: 12 },
  disabled: { opacity: 0.5 },
  box: {
    alignItems: "center",
    borderRadius: 6,
    borderWidth: 1.5,
    height: 24,
    justifyContent: "center",
    width: 24,
  },
  boxChecked: {
    backgroundColor: semantics.primary,
    borderColor: semantics.primary,
  },
  boxUnchecked: {
    backgroundColor: semantics.inputBackground,
    borderColor: semantics.input,
  },
  label: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansMedium,
    fontSize: fontSizes.sm,
  },
})
