import { fontSizes, mobileFonts, primitives, semantics } from "@kitchen-manager/design-tokens"
import { Search } from "lucide-react-native"
import { useState } from "react"
import { StyleSheet, TextInput, View } from "react-native"
import { Button } from "./Button"

export type SearchBarProps = {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  // Fired by the keyboard's search key, or the action button when shown.
  onSubmit?: (value: string) => void
  placeholder?: string
  tone?: "light" | "dark"
  actionLabel?: string
  testID?: string
}

export function SearchBar({
  value,
  defaultValue,
  onValueChange,
  onSubmit,
  placeholder = "Search pantry, recipes, or ingredients",
  tone = "light",
  actionLabel,
  testID,
}: SearchBarProps) {
  // RN has no FormData to read an uncontrolled value back from, so track the
  // text ourselves and prefer the controlled value when one is given.
  const [internal, setInternal] = useState(defaultValue ?? "")
  const [focused, setFocused] = useState(false)
  const current = value ?? internal
  const isDark = tone === "dark"

  function handleChange(text: string) {
    if (value === undefined) setInternal(text)
    onValueChange?.(text)
  }

  function submit() {
    onSubmit?.(current)
  }

  const input = (
    <TextInput
      value={value}
      defaultValue={defaultValue}
      onChangeText={handleChange}
      onSubmitEditing={submit}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      placeholder={placeholder}
      accessibilityLabel={placeholder}
      accessibilityRole="search"
      returnKeyType="search"
      autoCapitalize="none"
      autoCorrect={false}
      clearButtonMode="while-editing"
      placeholderTextColor={isDark ? primitives.forest[400] : semantics.mutedForeground}
      selectionColor={semantics.accent}
      style={[styles.input, isDark ? styles.inputDark : styles.inputLight]}
    />
  )

  if (isDark) {
    return (
      <View testID={testID} style={[styles.dark, focused && styles.darkFocused]}>
        <Search size={16} color={semantics.accent} strokeWidth={2} />
        {input}
      </View>
    )
  }

  return (
    <View testID={testID} style={[styles.light, focused && styles.lightFocused]}>
      <Search size={18} color={semantics.primary} strokeWidth={2} />
      {input}
      {actionLabel ? (
        <Button variant="primary" size="sm" onPress={submit}>
          {actionLabel}
        </Button>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  dark: {
    alignItems: "center",
    backgroundColor: semantics.foreground,
    borderColor: semantics.foreground,
    borderRadius: 999,
    borderWidth: 1.5,
    flexDirection: "row",
    gap: 10,
    height: 48,
    paddingHorizontal: 16,
    width: "100%",
  },
  // Stands in for the web focus ring, which RN can't draw outside the box.
  darkFocused: { borderColor: semantics.accent },
  input: {
    flex: 1,
    fontFamily: mobileFonts.sansRegular,
    minWidth: 0,
    paddingVertical: 0,
  },
  inputDark: { color: primitives.cream[50], fontSize: fontSizes.sm },
  inputLight: { color: semantics.foreground, fontSize: fontSizes.base },
  light: {
    alignItems: "center",
    backgroundColor: semantics.inputBackground,
    borderColor: semantics.input,
    borderRadius: 999,
    borderWidth: 1.5,
    flexDirection: "row",
    gap: 10,
    height: 56,
    paddingLeft: 16,
    paddingRight: 8,
    width: "100%",
  },
  lightFocused: { borderColor: semantics.primary },
})
