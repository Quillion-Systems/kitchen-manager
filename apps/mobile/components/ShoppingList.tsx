import { fontSizes, mobileFonts, primitives, semantics } from "@kitchen-manager/design-tokens"
import { Plus, X } from "lucide-react-native"
import { type ReactNode, useState } from "react"
import { StyleSheet, Text, View } from "react-native"
import { Badge, type BadgeVariant } from "./Badge"
import { Button } from "./Button"
import { Checkbox } from "./Checkbox"
import { IconButton, iconButtonIconColor } from "./IconButton"
import { Input } from "./Input"

// The Thyme shopping list: a surface card with a title + remaining-count pill,
// an "add item" field, items grouped by aisle, and an "In the basket" section
// for ticked-off items. Built from the mobile primitives (Checkbox, Badge,
// Input, IconButton, Button) so it inherits their tokens.
//
// Controlled: the parent owns `items` and persists changes. Every callback is
// optional; leave one out and its affordance disappears (no `onAdd` hides the
// add field, no `onRemove` hides the × buttons, and so on).
//
// Renders plain Views rather than a FlatList so it can sit inside a screen's
// ScrollView like the other cards; lists are short enough not to need
// virtualisation.

export type ShoppingItemTag = {
  label: string
  // Same tones as Badge: "warning" for low stock, "danger" for out of stock,
  // "soft" for recipe sources ("For: Thai green curry").
  tone: BadgeVariant
}

export type ShoppingItem = {
  id: string
  name: string
  // Free-text quantity ("2", "500 g", "1 bunch"), shown with tabular figures
  // so mixed units line up the way they do in the pantry table.
  qty?: string
  // Aisle / category heading. Items without one land under "Other".
  aisle?: string
  tag?: ShoppingItemTag
  checked: boolean
}

export type ShoppingListProps = {
  items: ShoppingItem[]
  title?: ReactNode
  onToggle?: (id: string, checked: boolean) => void
  onRemove?: (id: string) => void
  onAdd?: (name: string) => void
  onClearChecked?: () => void
  // Aisle display order. Aisles not listed sort alphabetically after these.
  aisleOrder?: string[]
}

const OTHER_AISLE = "Other"

export function ShoppingList({
  items,
  title = "Shopping list",
  onToggle,
  onRemove,
  onAdd,
  onClearChecked,
  aisleOrder = [],
}: ShoppingListProps) {
  const toBuy = items.filter((item) => !item.checked)
  const inBasket = items.filter((item) => item.checked)
  const groups = groupByAisle(toBuy, aisleOrder)

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        {typeof title === "string" ? (
          <Text style={styles.title} accessibilityRole="header">
            {title}
          </Text>
        ) : (
          title
        )}
        <Badge variant={toBuy.length === 0 ? "success" : "soft"} dot={toBuy.length === 0}>
          {toBuy.length === 0 ? "All done" : `${toBuy.length} to buy`}
        </Badge>
      </View>

      {onAdd ? <AddItemField onAdd={onAdd} /> : null}

      {items.length === 0 ? (
        <EmptyState />
      ) : (
        <View style={styles.groups}>
          {groups.map(([aisle, aisleItems]) => (
            <ShoppingListGroup key={aisle} label={aisle} count={aisleItems.length}>
              {aisleItems.map((item, index) => (
                <ShoppingListRow
                  key={item.id}
                  item={item}
                  first={index === 0}
                  onToggle={onToggle}
                  onRemove={onRemove}
                />
              ))}
            </ShoppingListGroup>
          ))}

          {inBasket.length > 0 ? (
            <ShoppingListGroup
              label="In the basket"
              count={inBasket.length}
              action={
                onClearChecked ? (
                  <Button variant="ghost" size="sm" onPress={onClearChecked}>
                    Clear
                  </Button>
                ) : null
              }
            >
              {inBasket.map((item, index) => (
                <ShoppingListRow
                  key={item.id}
                  item={item}
                  first={index === 0}
                  onToggle={onToggle}
                  onRemove={onRemove}
                />
              ))}
            </ShoppingListGroup>
          ) : null}
        </View>
      )}
    </View>
  )
}

export function ShoppingListGroup({
  label,
  count,
  action,
  children,
}: {
  label: string
  count?: number
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <View>
      <View style={styles.groupHeader}>
        <Text style={styles.groupLabel} accessibilityRole="header">
          {label}
          {count !== undefined ? <Text style={styles.groupCount}> {count}</Text> : null}
        </Text>
        {action}
      </View>
      <View style={styles.groupList}>{children}</View>
    </View>
  )
}

export function ShoppingListRow({
  item,
  first = false,
  onToggle,
  onRemove,
}: {
  item: ShoppingItem
  // RN has no :first-child, so the parent says which row skips the divider.
  first?: boolean
  onToggle?: (id: string, checked: boolean) => void
  onRemove?: (id: string) => void
}) {
  return (
    <View style={[styles.row, !first && styles.rowDivider]}>
      <View style={styles.rowMain}>
        <Checkbox
          checked={item.checked}
          onCheckedChange={(checked) => onToggle?.(item.id, checked)}
          disabled={!onToggle}
          accessibilityLabel={`${item.checked ? "Unmark" : "Mark"} ${item.name} as bought`}
        >
          {/* Phone layout from web: the quantity sits under the name so long
              tags can't collide with it. */}
          <View style={styles.rowText}>
            <Text
              numberOfLines={1}
              style={[styles.name, item.checked ? styles.nameChecked : styles.nameIdle]}
            >
              {item.name}
            </Text>
            {item.tag && !item.checked ? (
              <Badge variant={item.tag.tone} dot={item.tag.tone !== "soft"}>
                {item.tag.label}
              </Badge>
            ) : null}
            {item.qty ? (
              <Text style={[styles.qty, item.checked ? styles.qtyChecked : styles.qtyIdle]}>
                {item.qty}
              </Text>
            ) : null}
          </View>
        </Checkbox>
      </View>
      {onRemove ? (
        <IconButton
          variant="ghost"
          size="sm"
          accessibilityLabel={`Remove ${item.name}`}
          onPress={() => onRemove(item.id)}
        >
          <X size={18} strokeWidth={2.5} color={semantics.mutedForeground} />
        </IconButton>
      ) : null}
    </View>
  )
}

function AddItemField({ onAdd }: { onAdd: (name: string) => void }) {
  const [value, setValue] = useState("")
  const trimmed = value.trim()

  function submit() {
    if (!trimmed) return
    onAdd(trimmed)
    setValue("")
  }

  return (
    <View style={styles.addRow}>
      <View style={styles.addField}>
        <Input
          value={value}
          onChangeText={setValue}
          onSubmitEditing={submit}
          // Keep the keyboard up so several items can be added in a row.
          submitBehavior="submit"
          returnKeyType="done"
          placeholder="Add an item, e.g. 2 lemons"
          accessibilityLabel="Add an item"
          leftSlot={<Plus size={20} color={semantics.mutedForeground} />}
        />
      </View>
      <IconButton
        variant="accent"
        accessibilityLabel="Add to list"
        disabled={!trimmed}
        onPress={submit}
      >
        <Plus size={20} strokeWidth={2.5} color={iconButtonIconColor.accent} />
      </IconButton>
    </View>
  )
}

function EmptyState() {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyTitle}>Nothing on the list</Text>
      <Text style={styles.emptyBody}>Add items above, or send ingredients here from a recipe.</Text>
    </View>
  )
}

function groupByAisle(items: ShoppingItem[], order: string[]): Array<[string, ShoppingItem[]]> {
  const map = new Map<string, ShoppingItem[]>()
  for (const item of items) {
    const aisle = item.aisle ?? OTHER_AISLE
    const bucket = map.get(aisle)
    if (bucket) bucket.push(item)
    else map.set(aisle, [item])
  }
  const rank = (aisle: string) => {
    const index = order.indexOf(aisle)
    if (index !== -1) return index
    return aisle === OTHER_AISLE ? Number.POSITIVE_INFINITY : order.length
  }
  return [...map.entries()].sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b))
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: semantics.surface,
    borderColor: semantics.border,
    borderRadius: 24,
    borderWidth: 1,
    gap: 20,
    padding: 16,
    width: "100%",
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
  },
  title: {
    color: semantics.foreground,
    flexShrink: 1,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes["2xl"],
  },
  groups: { gap: 20 },
  groupHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    justifyContent: "space-between",
    minHeight: 36,
  },
  groupLabel: {
    color: primitives.forest[700],
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes["2xs"],
    letterSpacing: fontSizes["2xs"] * 0.06,
    textTransform: "uppercase",
  },
  groupCount: { color: semantics.mutedForeground },
  groupList: {
    backgroundColor: semantics.inputBackground,
    borderColor: semantics.border,
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
  },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    minHeight: 56,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  rowDivider: { borderTopColor: semantics.border, borderTopWidth: 1 },
  rowMain: { flex: 1, minWidth: 0 },
  rowText: {
    alignItems: "center",
    columnGap: 10,
    flex: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: 4,
  },
  name: {
    flexShrink: 1,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.sm,
  },
  nameChecked: {
    color: semantics.mutedForeground,
    textDecorationColor: primitives.forest[400],
    textDecorationLine: "line-through",
  },
  nameIdle: { color: semantics.foreground },
  qty: {
    fontFamily: mobileFonts.sansMedium,
    fontSize: fontSizes.sm,
    fontVariant: ["tabular-nums"],
    width: "100%",
  },
  qtyChecked: { color: semantics.mutedForeground },
  qtyIdle: { color: semantics.foreground },
  addRow: { alignItems: "center", flexDirection: "row", gap: 8 },
  addField: { flex: 1 },
  empty: {
    alignItems: "center",
    borderColor: semantics.input,
    borderRadius: 16,
    borderStyle: "dashed",
    borderWidth: 1,
    gap: 4,
    paddingHorizontal: 24,
    paddingVertical: 40,
  },
  emptyTitle: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes["2xl"],
    textAlign: "center",
  },
  emptyBody: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
    textAlign: "center",
  },
})
