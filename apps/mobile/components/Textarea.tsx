import { fontSizes, lineHeights, mobileFonts, semantics } from "@kitchen-manager/design-tokens"
import { type ReactNode, useState } from "react"
import {
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  View,
  type ViewStyle,
} from "react-native"

export type TextareaProps = Omit<TextInputProps, "style" | "multiline"> & {
  invalid?: boolean
  // Mirrors the web `disabled` attribute; maps to `editable={false}`.
  disabled?: boolean
  containerStyle?: ViewStyle
}

export function Textarea({
  invalid = false,
  disabled,
  editable,
  containerStyle,
  onFocus,
  onBlur,
  ...rest
}: TextareaProps) {
  const [focused, setFocused] = useState(false)
  const isDisabled = disabled || editable === false

  const borderColor = isDisabled
    ? semantics.border
    : invalid
      ? semantics.destructive
      : focused
        ? semantics.primary
        : semantics.input
  const backgroundColor = isDisabled ? semantics.muted : semantics.inputBackground
  const color = isDisabled ? semantics.mutedForeground : semantics.foreground

  return (
    <View style={[styles.container, { backgroundColor, borderColor }, containerStyle]}>
      <TextInput
        multiline
        // Android centers multiline text vertically by default; web's textarea
        // starts at the top.
        textAlignVertical="top"
        placeholderTextColor={semantics.mutedForeground}
        selectionColor={semantics.accent}
        editable={!isDisabled}
        accessibilityState={{ disabled: isDisabled }}
        onFocus={(e) => {
          setFocused(true)
          onFocus?.(e)
        }}
        onBlur={(e) => {
          setFocused(false)
          onBlur?.(e)
        }}
        style={[styles.input, { color }]}
        {...rest}
      />
    </View>
  )
}

export type TextareaFieldProps = TextareaProps & {
  label: ReactNode
  hint?: ReactNode
  error?: ReactNode
}

export function TextareaField({
  label,
  hint,
  error,
  disabled,
  accessibilityLabel,
  ...textareaProps
}: TextareaFieldProps) {
  const invalid = !!error
  const resolvedA11yLabel = accessibilityLabel ?? (typeof label === "string" ? label : undefined)
  // RN has no aria-describedby; fold the hint into the accessibility hint so
  // screen readers still announce it after the label.
  const a11yHint =
    textareaProps.accessibilityHint ??
    (typeof error === "string" ? error : typeof hint === "string" ? hint : undefined)

  return (
    <View style={styles.field}>
      <Text style={[styles.label, disabled && styles.labelDisabled]}>{label}</Text>
      <Textarea
        {...textareaProps}
        disabled={disabled}
        invalid={invalid}
        accessibilityLabel={resolvedA11yLabel}
        accessibilityHint={a11yHint}
      />
      {error ? (
        typeof error === "string" ? (
          <Text accessibilityLiveRegion="polite" style={styles.error}>
            {error}
          </Text>
        ) : (
          error
        )
      ) : hint ? (
        typeof hint === "string" ? (
          <Text style={styles.hint}>{hint}</Text>
        ) : (
          hint
        )
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    borderWidth: 1.5,
    // min-h-24
    minHeight: 96,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  error: {
    color: semantics.destructive,
    fontFamily: mobileFonts.sansMedium,
    fontSize: fontSizes.xs,
  },
  field: { gap: 8, width: "100%" },
  hint: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.xs,
  },
  input: {
    flex: 1,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.base,
    lineHeight: fontSizes.base * lineHeights.normal,
    // iOS pads multiline inputs; the container's padding controls spacing.
    padding: 0,
  },
  label: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.sm,
  },
  labelDisabled: { color: semantics.mutedForeground },
})
