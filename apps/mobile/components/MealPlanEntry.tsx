import { fontSizes, mobileFonts, primitives, semantics } from "@kitchen-manager/design-tokens"
import { isGone, type PlanEntryRow, planEntryDetail } from "@kitchen-manager/powersync"
import { ChefHat, NotebookPen, Package } from "lucide-react-native"
import { useState } from "react"
import { Image, Pressable, StyleSheet, Text, View } from "react-native"
import { ActionMenu } from "./ActionMenu"

// RN mirror of apps/web/src/components/meal-plan-entry.tsx — one thing on the
// meal plan: a recipe, a product or a note. EntryRow is the roomy version for a
// day; EntryBlock fits a column of the week board on a wide tablet.

export const ENTRY_ICONS = { recipe: ChefHat, product: Package, note: NotebookPen }

export type EntryActions = {
  // Moves the entry at `index` up (-1) or down (+1) within its meal.
  onMove: (entries: PlanEntryRow[], index: number, delta: -1 | 1) => void
  onRemove: (entry: PlanEntryRow) => void
  // Opens the entry's recipe or product. Never called for notes.
  onOpenEntry?: (entry: PlanEntryRow) => void
}

export type EntryProps = EntryActions & {
  // Everything in the same meal, in order, and which of them this is.
  entries: PlanEntryRow[]
  index: number
}

// The picture of a recipe or product. Without one, or when it fails to load, an
// icon takes its place. Decorative: the name is always next to it.
export function EntryImage({ src, kind }: { src: string | null; kind: "recipe" | "product" }) {
  // The address that failed, so a new `src` gets its own try.
  const [failed, setFailed] = useState<string | null>(null)
  const Icon = ENTRY_ICONS[kind]
  if (src && src !== failed) {
    return (
      <Image
        accessible={false}
        source={{ uri: src }}
        onError={() => setFailed(src)}
        resizeMode="cover"
        style={[styles.tile, styles.picture]}
      />
    )
  }
  return (
    <View
      accessible={false}
      style={[styles.tile, kind === "recipe" ? styles.tileRecipe : styles.tileProduct]}
    >
      <Icon size={20} color={semantics.primary} />
    </View>
  )
}

function EntryName({
  entry,
  onOpenEntry,
  small = false,
}: {
  entry: PlanEntryRow
  onOpenEntry?: (entry: PlanEntryRow) => void
  small?: boolean
}) {
  const name = (
    <Text
      style={[styles.name, small && styles.nameSmall, entry.kind === "note" && styles.nameNote]}
    >
      {entry.display_name}
    </Text>
  )
  if (entry.kind === "note" || !onOpenEntry) return name
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => onOpenEntry(entry)}
      hitSlop={small ? 4 : 12}
      style={({ pressed }) => pressed && styles.pressed}
    >
      {name}
    </Pressable>
  )
}

function EntryMenu({ entries, index, onMove, onRemove }: EntryProps) {
  const entry = entries[index]
  if (!entry) return null
  return (
    <ActionMenu
      label={`Options for ${entry.display_name}`}
      variant="ghost"
      items={[
        ...(entries.length > 1
          ? [
              {
                label: "Move up",
                onSelect: () => onMove(entries, index, -1),
                disabled: index === 0,
              },
              {
                label: "Move down",
                onSelect: () => onMove(entries, index, 1),
                disabled: index === entries.length - 1,
              },
              { type: "divider" as const },
            ]
          : []),
        { label: "Remove", destructive: true, onSelect: () => onRemove(entry) },
      ]}
    />
  )
}

export function EntryRow(props: EntryProps) {
  const entry = props.entries[props.index]
  if (!entry) return null
  const detail = planEntryDetail(entry)
  return (
    <View style={[styles.row, entry.kind === "note" && styles.rowNote]}>
      {entry.kind === "note" ? null : <EntryImage src={entry.image_url} kind={entry.kind} />}
      <View style={styles.rowText}>
        <EntryName entry={entry} onOpenEntry={props.onOpenEntry} />
        {detail ? <Text style={styles.detail}>{detail}</Text> : null}
      </View>
      <EntryMenu {...props} />
    </View>
  )
}

export function EntryBlock(props: EntryProps) {
  const entry = props.entries[props.index]
  if (!entry) return null
  // An entry whose recipe or product is gone keeps the icon of what it was.
  const kind = isGone(entry) ? (entry.recipe_id ? "recipe" : "product") : entry.kind
  const Icon = ENTRY_ICONS[kind]
  const fallback = { recipe: "Recipe", product: "Product", note: "Note" }[kind]
  return (
    <View
      style={[
        styles.block,
        { recipe: styles.blockRecipe, product: styles.blockProduct, note: styles.blockNote }[
          entry.kind
        ],
      ]}
    >
      <EntryName entry={entry} onOpenEntry={props.onOpenEntry} small />
      <View style={styles.blockFoot}>
        <Icon size={12} color={primitives.forest[700]} />
        <Text style={styles.blockDetail}>{planEntryDetail(entry) ?? fallback}</Text>
        <EntryMenu {...props} />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  block: { borderRadius: 12, borderWidth: 1.5, paddingLeft: 10, paddingTop: 8 },
  blockDetail: {
    color: primitives.forest[700],
    flex: 1,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.xs,
  },
  blockFoot: { alignItems: "center", flexDirection: "row", gap: 4 },
  blockNote: { borderColor: semantics.input, borderStyle: "dashed" },
  blockProduct: { backgroundColor: semantics.inputBackground, borderColor: semantics.border },
  blockRecipe: { backgroundColor: semantics.soft, borderColor: semantics.soft },
  detail: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
  },
  name: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.base,
    lineHeight: 22,
  },
  nameNote: { fontFamily: mobileFonts.sansMedium },
  nameSmall: { fontSize: fontSizes.sm, lineHeight: 19, paddingRight: 10 },
  picture: {
    backgroundColor: semantics.inputBackground,
    borderColor: semantics.border,
    borderWidth: 1,
  },
  pressed: { opacity: 0.6 },
  row: { alignItems: "center", flexDirection: "row", gap: 12, paddingVertical: 8 },
  rowNote: { minHeight: 52, paddingVertical: 4 },
  rowText: { alignItems: "flex-start", flex: 1 },
  tile: {
    alignItems: "center",
    borderRadius: 12,
    height: 56,
    justifyContent: "center",
    width: 56,
  },
  tileProduct: { backgroundColor: semantics.muted },
  tileRecipe: { backgroundColor: semantics.soft },
})
