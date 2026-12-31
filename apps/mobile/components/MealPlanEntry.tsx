import { fontSizes, mobileFonts, primitives, semantics } from "@kitchen-manager/design-tokens"
import { isGone, type PlanEntryRow, planEntryDetail } from "@kitchen-manager/powersync"
import { ArrowRight, ChefHat, NotebookPen, Package, ScrollText, Trash2 } from "lucide-react-native"
import { Fragment, type ReactNode, useState } from "react"
import { Image, Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native"
import { ActionMenu } from "./ActionMenu"
import { DragGrip, DragRow, DropGap } from "./DragArea"
import { usePhone } from "./layout"
import type { EntryLanding } from "./mealPlanDrag"
import { Cascade } from "./motion"
import { ActionSheet } from "./Sheet"
import { SwipeRow } from "./SwipeRow"

// RN mirror of apps/web/src/components/meal-plan-entry.tsx — one thing on the
// meal plan: a recipe, a product or a note. EntryRow is the roomy version for a
// day; EntryBlock fits a column of the week board on a wide tablet. Both can be
// dragged. On phones a row swipes, and pressing it opens its actions.

export const ENTRY_ICONS = { recipe: ChefHat, product: Package, note: NotebookPen }

export type EntryActions = {
  // Moves the entry at `index` one up or down within its meal, for screen readers.
  onStep: (entries: PlanEntryRow[], index: number, delta: -1 | 1) => void
  onNextDay: (entry: PlanEntryRow) => void
  onRemove: (entry: PlanEntryRow) => void
  // Opens the entry's recipe or product. Never called for notes.
  onOpenEntry?: (entry: PlanEntryRow) => void
}

export type EntryProps = EntryActions & {
  // Everything in the same meal, in order, and which of them this is.
  entries: PlanEntryRow[]
  index: number
}

// The entries of one meal, with a gap where the one being dragged would land.
export function EntryList({
  zone,
  entries,
  landing,
  block = false,
  ...actions
}: EntryActions & {
  // The DropZone this is in.
  zone: string
  entries: PlanEntryRow[]
  // Only while it would land in this meal.
  landing: EntryLanding | null
  // Blocks for a column of the week, rather than rows.
  block?: boolean
}) {
  const gap = landing ? (
    <DropGap height={landing.height} style={block ? styles.blockGap : undefined} />
  ) : null
  const Entry = block ? EntryBlock : EntryRow
  // The held one is out of sight, so the row after it can be the first.
  return (
    <>
      {entries.map((entry, index) => (
        <Fragment key={entry.id}>
          {landing?.before === entry.id ? gap : null}
          <DragRow id={entry.id} zone={zone}>
            <Cascade index={index}>
              <Entry entries={entries} index={index} {...actions} />
            </Cascade>
          </DragRow>
        </Fragment>
      ))}
      {landing && landing.before === null ? gap : null}
    </>
  )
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
      // Holding it picks the row up, so letting go isn't a press.
      onLongPress={() => {}}
      delayLongPress={300}
      hitSlop={small ? 4 : 12}
      style={({ pressed }) => pressed && styles.pressed}
    >
      {name}
    </Pressable>
  )
}

function EntryMenu({
  entry,
  onNextDay,
  onRemove,
}: Pick<EntryActions, "onNextDay" | "onRemove"> & { entry: PlanEntryRow }) {
  return (
    <ActionMenu
      label={`Options for ${entry.display_name}`}
      variant="ghost"
      items={[
        { label: "Move to the next day", onSelect: () => onNextDay(entry) },
        { label: "Remove", destructive: true, onSelect: () => onRemove(entry) },
      ]}
    />
  )
}

// What it says, without the actions.
function EntryText({ entry, name }: { entry: PlanEntryRow; name: ReactNode }) {
  const detail = planEntryDetail(entry)
  return (
    <View style={styles.rowText}>
      {name}
      {detail ? <Text style={styles.detail}>{detail}</Text> : null}
    </View>
  )
}

export function EntryRow({ entries, index, onStep, onNextDay, onRemove, onOpenEntry }: EntryProps) {
  const phone = usePhone()
  const [open, setOpen] = useState(false)
  const entry = entries[index]
  if (!entry) return null
  const { kind, display_name: name } = entry
  const image = kind === "note" ? null : <EntryImage src={entry.image_url} kind={kind} />
  const grip = (
    <DragGrip id={entry.id} name={name} onMove={(delta) => onStep(entries, index, delta)} />
  )
  const row: ViewStyle = { ...styles.row, ...(kind === "note" ? styles.rowNote : null) }

  if (!phone) {
    return (
      <View style={row}>
        {grip}
        {image}
        <EntryText entry={entry} name={<EntryName entry={entry} onOpenEntry={onOpenEntry} />} />
        <EntryMenu entry={entry} onNextDay={onNextDay} onRemove={onRemove} />
      </View>
    )
  }
  return (
    <>
      <SwipeRow
        inset
        start={[
          {
            label: "Next day",
            icon: ArrowRight,
            tone: "go",
            removes: true,
            onSelect: () => onNextDay(entry),
          },
        ]}
        end={[
          {
            label: "Remove",
            icon: Trash2,
            tone: "delete",
            removes: true,
            onSelect: () => onRemove(entry),
          },
        ]}
        style={row}
      >
        <Pressable
          accessibilityRole="button"
          onPress={() => setOpen(true)}
          // Holding it picks the row up, so letting go isn't a press.
          onLongPress={() => {}}
          delayLongPress={300}
          style={({ pressed }) => [styles.press, pressed && styles.pressed]}
        >
          {image}
          <EntryText entry={entry} name={<EntryName entry={entry} />} />
        </Pressable>
        {/* By the thumb. On wide screens it's first, away from the menu. */}
        {grip}
      </SwipeRow>
      <ActionSheet
        open={open}
        title={name}
        description={planEntryDetail(entry)}
        media={image}
        onClose={() => setOpen(false)}
        actions={[
          ...(kind !== "note" && onOpenEntry
            ? [
                {
                  label: kind === "recipe" ? "Open recipe" : "See details",
                  icon: kind === "recipe" ? ChefHat : ScrollText,
                  onSelect: () => onOpenEntry(entry),
                },
              ]
            : []),
          {
            label: "Move to the next day",
            icon: ArrowRight,
            onSelect: () => onNextDay(entry),
          },
          {
            label: "Remove",
            icon: Trash2,
            tone: "destructive",
            onSelect: () => onRemove(entry),
          },
        ]}
      />
    </>
  )
}

export function EntryBlock({ entries, index, onNextDay, onRemove, onOpenEntry }: EntryProps) {
  const entry = entries[index]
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
      <EntryName entry={entry} onOpenEntry={onOpenEntry} small />
      <View style={styles.blockFoot}>
        <Icon size={12} color={primitives.forest[700]} />
        <Text style={styles.blockDetail}>{planEntryDetail(entry) ?? fallback}</Text>
        <EntryMenu entry={entry} onNextDay={onNextDay} onRemove={onRemove} />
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
  // The column behind it is the usual colour of a gap.
  blockGap: {
    backgroundColor: semantics.background,
    borderColor: semantics.input,
    borderRadius: 12,
    borderStyle: "dashed",
    borderWidth: 1.5,
  },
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
  press: { alignItems: "center", flex: 1, flexDirection: "row", gap: 12, minHeight: 44 },
  pressed: { opacity: 0.6 },
  row: {
    alignItems: "center",
    backgroundColor: semantics.surface,
    flexDirection: "row",
    gap: 12,
    paddingVertical: 8,
  },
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
