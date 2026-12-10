import { addTagName, filterCountLabel, TAG_NAME_MAX, type Tag } from "@kitchen-manager/powersync"
import { useState } from "react"
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native"

// Tag chips and inputs shared by the Products, Inventory and Recipes screens.

// A product's tags, read-only.
export function TagChips({ tags }: { tags: Tag[] }) {
  if (tags.length === 0) return null
  return (
    <View style={styles.wrap}>
      {tags.map((tag) => (
        <View key={tag.id} style={styles.chip}>
          <Text style={styles.chipText}>{tag.name}</Text>
        </View>
      ))}
    </View>
  )
}

// Choose a product's tags: type to find or create one ("done" or a comma adds
// it, or tap a suggestion), tap a chip's ✕ to remove it. Typed text that wasn't
// added yet is added when the field loses focus, so it isn't lost on Save.
export function TagInput({
  value,
  onChange,
  suggestions,
  placeholder = "Add a tag, e.g. Soda",
}: {
  value: string[]
  onChange: (tags: string[]) => void
  suggestions: string[]
  placeholder?: string
}) {
  const [draft, setDraft] = useState("")
  const commit = (text = draft) => {
    if (text.trim()) onChange(addTagName(value, text))
    setDraft("")
  }
  const chosen = new Set(value.map((v) => v.toLowerCase()))
  const query = draft.trim().toLowerCase()
  const matches = query
    ? suggestions
        .filter((s) => !chosen.has(s.toLowerCase()) && s.toLowerCase().includes(query))
        .slice(0, 8)
    : []

  return (
    <View style={styles.field}>
      <Text style={styles.label}>Tags</Text>
      {value.length > 0 ? (
        <View style={styles.wrap}>
          {value.map((name) => (
            <Pressable
              key={name.toLowerCase()}
              onPress={() => onChange(value.filter((v) => v !== name))}
              accessibilityRole="button"
              accessibilityLabel={`Remove tag ${name}`}
              style={styles.chip}
            >
              <Text style={styles.chipText}>{name} ✕</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      <TextInput
        style={styles.input}
        value={draft}
        maxLength={TAG_NAME_MAX}
        onChangeText={(text) => {
          if (text.includes(",")) commit(text.replace(",", ""))
          else setDraft(text)
        }}
        onSubmitEditing={() => commit()}
        onBlur={() => commit()}
        submitBehavior="submit"
        returnKeyType="done"
        placeholder={placeholder}
        placeholderTextColor="#525252"
        accessibilityLabel="Add a tag"
      />
      {matches.length > 0 ? (
        <View style={styles.wrap}>
          {matches.map((name) => (
            <Pressable
              key={name}
              onPress={() => commit(name)}
              accessibilityRole="button"
              accessibilityLabel={`Add tag ${name}`}
              style={[styles.chip, styles.suggestion]}
            >
              <Text style={styles.chipText}>+ {name}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  )
}

// A sideways-scrolling row of tags to filter a list by. Picking several shows
// items with any of them. Shows nothing when no tags are in use.
export function TagFilter({
  tags,
  selected,
  onToggle,
  onClear,
  shown,
  total,
}: {
  tags: Tag[]
  selected: ReadonlySet<string>
  onToggle: (id: string) => void
  onClear: () => void
  shown: number
  total: number
}) {
  if (tags.length === 0) return null
  return (
    <View style={styles.filter}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {tags.map((tag) => {
          const on = selected.has(tag.id)
          return (
            <Pressable
              key={tag.id}
              onPress={() => onToggle(tag.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`Filter by ${tag.name}`}
              style={[styles.filterChip, on && styles.filterChipOn]}
            >
              <Text style={[styles.filterText, on && styles.filterTextOn]}>{tag.name}</Text>
            </Pressable>
          )
        })}
      </ScrollView>
      {selected.size > 0 ? (
        <View style={styles.row}>
          <Text style={styles.count}>{filterCountLabel(shown, total)}</Text>
          <Pressable onPress={onClear} hitSlop={8} accessibilityRole="button">
            <Text style={styles.clear}>Clear</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: { color: "#a3a3a3", fontSize: 12 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  row: { alignItems: "center", flexDirection: "row", gap: 8 },
  chip: {
    borderColor: "#404040",
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  suggestion: { borderStyle: "dashed" },
  chipText: { color: "#d4d4d4", fontSize: 12 },
  input: {
    backgroundColor: "#0a0a0a",
    borderColor: "#404040",
    borderRadius: 8,
    borderWidth: 1,
    color: "#e5e5e5",
    fontSize: 15,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  filter: { gap: 8, marginBottom: 12 },
  filterChip: {
    borderColor: "#404040",
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  filterChipOn: { backgroundColor: "rgba(14,165,233,0.15)", borderColor: "#0ea5e9" },
  filterText: { color: "#a3a3a3", fontSize: 13 },
  filterTextOn: { color: "#7dd3fc" },
  count: { color: "#737373", fontSize: 12 },
  clear: { color: "#38bdf8", fontSize: 12 },
})
