import { fontSizes, mobileFonts, semantics } from "@kitchen-manager/design-tokens"
import { ChevronDown, Plus } from "lucide-react-native"
import { useState } from "react"
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native"
import { Button } from "./Button"
import { Checkbox } from "./Checkbox"
import { ChoiceField } from "./ChoiceField"
import { Input } from "./Input"
import { ChoicePanel } from "./Pane"

// RN mirror of apps/web/src/components/tag-select.tsx — picks a product's tags
// from a list of checkboxes, like the tag filter. Typing narrows the list, and a
// name that isn't there yet can be added.
export type TagSelectProps = {
  label: string
  // Heads the list when it opens.
  title?: string
  value: ReadonlyArray<string>
  onChange: (tags: string[]) => void
  options: ReadonlyArray<string>
  placeholder?: string
}

const MAX = 50

export function TagSelect({
  label,
  title = "Tags",
  value,
  onChange,
  options,
  placeholder = "Pick tags",
}: TagSelectProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  // Picked ones lead. The order is set when it opens, so none move while picking.
  const [names, setNames] = useState<string[]>([])

  const toggle = (tag: string) =>
    onChange(value.includes(tag) ? value.filter((t) => t !== tag) : [...value, tag])
  const typed = query.trim()
  const found = names.filter((name) => name.toLowerCase().includes(typed.toLowerCase()))
  const same = names.find((name) => name.toLowerCase() === typed.toLowerCase())
  function add() {
    if (!typed) return
    const tag = same ?? typed
    if (!same) setNames([tag, ...names])
    if (!value.includes(tag)) onChange([...value, tag])
    setQuery("")
  }

  return (
    <>
      <ChoiceField
        label={label}
        value={value.length ? value.join(", ") : null}
        placeholder={placeholder}
        icon={ChevronDown}
        open={open}
        onPress={() => {
          setQuery("")
          setNames([...new Set([...value, ...options])])
          setOpen(true)
        }}
      />
      <ChoicePanel open={open} title={title} onClose={() => setOpen(false)}>
        <Input
          accessibilityLabel="Find or add a tag"
          placeholder="Find or add a tag"
          maxLength={MAX}
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={add}
          submitBehavior="submit"
          returnKeyType="done"
        />
        {/* A set height, so the sheet keeps its own while typing. */}
        <ScrollView nestedScrollEnabled keyboardShouldPersistTaps="handled" style={styles.list}>
          {typed && !same ? (
            <Pressable
              accessibilityRole="button"
              onPress={add}
              style={({ pressed }) => [styles.add, pressed && styles.pressed]}
            >
              <View style={styles.plus}>
                <Plus size={16} color={semantics.accentForeground} />
              </View>
              <Text numberOfLines={1} style={styles.addText}>{`Add “${typed}”`}</Text>
            </Pressable>
          ) : null}
          {found.map((name) => (
            <Checkbox
              key={name}
              checked={value.includes(name)}
              onCheckedChange={() => toggle(name)}
              style={styles.option}
            >
              {name}
            </Checkbox>
          ))}
        </ScrollView>
        <Button onPress={() => setOpen(false)}>Done</Button>
      </ChoicePanel>
    </>
  )
}

const styles = StyleSheet.create({
  add: { alignItems: "center", borderRadius: 14, flexDirection: "row", gap: 12, minHeight: 44 },
  addText: {
    color: semantics.foreground,
    flexShrink: 1,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.sm,
  },
  list: { height: 264 },
  option: { minHeight: 44 },
  plus: {
    alignItems: "center",
    backgroundColor: semantics.accent,
    borderRadius: 6,
    height: 24,
    justifyContent: "center",
    width: 24,
  },
  pressed: { backgroundColor: semantics.muted },
})
