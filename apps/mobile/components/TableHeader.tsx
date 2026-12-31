import { fontSizes, mobileFonts, primitives, semantics } from "@kitchen-manager/design-tokens"
import { Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native"

// RN mirror of apps/web/src/components/table-header.tsx — the title row of a
// table or a list with columns. Titles with a `sortKey` are buttons that sort by
// it. Give each column the same width as its cells so the two line up.

export type TableColumn<K extends string = string> = {
  label: string
  // Left out, the title is plain text.
  sortKey?: K
  align?: "left" | "right"
  // The column's width or flex, as on its cells.
  style?: ViewStyle
}

export type TableHeaderProps<K extends string = string> = {
  columns: ReadonlyArray<TableColumn<K>>
  // The column sorted by, if it's one of these.
  sortKey?: K | null
  // 1 is ascending.
  sortDir?: 1 | -1
  onSort?: (key: K) => void
  style?: ViewStyle
}

export function TableHeader<K extends string = string>({
  columns,
  sortKey,
  sortDir = 1,
  onSort,
  style,
}: TableHeaderProps<K>) {
  return (
    <View style={[styles.root, style]}>
      {columns.map(({ label, sortKey: key, align, style: column }) => {
        const cell = [styles.cell, align === "right" && styles.right, column]
        if (!key) {
          return (
            <View key={label} style={cell}>
              <Text style={styles.label}>{label}</Text>
            </View>
          )
        }
        const active = sortKey === key
        const arrow = active ? (sortDir === 1 ? "↑" : "↓") : "↕"
        return (
          <Pressable
            key={label}
            accessibilityRole="button"
            accessibilityLabel={
              active ? `${label}, sorted ${sortDir === 1 ? "ascending" : "descending"}` : label
            }
            accessibilityHint="Sorts the list"
            onPress={() => onSort?.(key)}
            style={cell}
          >
            <Text style={[styles.label, active && styles.active]}>{label}</Text>
            <Text style={[styles.label, active && styles.active]}>{arrow}</Text>
          </Pressable>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  active: { color: semantics.foreground },
  cell: { alignItems: "center", flexDirection: "row", gap: 6, height: 48 },
  label: {
    color: semantics.primary,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.xs,
  },
  right: { justifyContent: "flex-end" },
  root: {
    alignItems: "center",
    backgroundColor: primitives.cream[300],
    flexDirection: "row",
  },
})
