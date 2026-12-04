import { fontSizes, mobileFonts, primitives, semantics } from "@kitchen-manager/design-tokens"
import { Pressable, StyleSheet, Text, View } from "react-native"
import { Badge, type BadgeVariant } from "./Badge"

// Mobile pantry list — the native counterpart of apps/web/src/components/
// pantry-table.tsx. On a 390 dp phone, a 940 px 6-column table is unusable,
// so the same data renders as a stacked card list. Content matches the web
// row-for-row; layout does not.
//
// Named PantryList (not PantryTable) because it is not a table, and screens
// should pick the right component for the form factor without the file
// name lying about what they got.

export type PantryStatusTone = BadgeVariant

export type PantryRow = {
  id: string
  initial: string
  name: string
  location: string
  qty: string
  expires: string
  status: { label: string; tone: PantryStatusTone }
  action?: { label: string; onPress?: () => void }
}

export type PantryListProps = {
  rows: PantryRow[]
}

export function PantryList({ rows }: PantryListProps) {
  return (
    <View style={styles.list}>
      {rows.map((row) => (
        <PantryCard key={row.id} row={row} />
      ))}
    </View>
  )
}

export function PantryCard({ row }: { row: PantryRow }) {
  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.initialTile}>
          <Text style={styles.initialText}>{row.initial}</Text>
        </View>
        <Text style={styles.name} numberOfLines={1}>
          {row.name}
        </Text>
        <Badge variant={row.status.tone} dot>
          {row.status.label}
        </Badge>
      </View>
      <View style={styles.meta}>
        <Text style={styles.metaText}>{row.location}</Text>
        <Text style={styles.metaDot}>·</Text>
        <Text style={styles.qty}>{row.qty}</Text>
        <Text style={styles.metaDot}>·</Text>
        <Text style={styles.metaText}>{row.expires}</Text>
      </View>
      {row.action ? (
        <View style={styles.actionRow}>
          <Pressable
            accessibilityRole="button"
            onPress={row.action.onPress}
            hitSlop={8}
            style={styles.actionButton}
          >
            <Text style={styles.actionText}>{row.action.label}</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  list: {
    gap: 12,
  },
  card: {
    backgroundColor: semantics.surface,
    borderColor: semantics.border,
    borderRadius: 16,
    borderWidth: 1,
    gap: 10,
    padding: 16,
  },
  cardHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
  },
  initialTile: {
    alignItems: "center",
    backgroundColor: primitives.forest[200],
    borderRadius: 9,
    height: 32,
    justifyContent: "center",
    width: 32,
  },
  initialText: {
    color: semantics.primary,
    fontFamily: mobileFonts.sansBold,
    fontSize: 13,
  },
  name: {
    color: semantics.foreground,
    flex: 1,
    fontFamily: mobileFonts.sansBold,
    fontSize: 15,
  },
  meta: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    paddingLeft: 44, // initialTile width + cardHeader gap, keeps meta aligned under the name
  },
  metaText: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
  },
  metaDot: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
  },
  qty: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansMedium,
    fontSize: fontSizes.sm,
    // RN doesn't resolve variable monospace reliably; sm + medium weight
    // keeps alignment legible across mixed units without a monospace dep.
  },
  actionRow: {
    alignItems: "flex-end",
    flexDirection: "row",
    justifyContent: "flex-end",
  },
  actionButton: {
    paddingVertical: 4,
  },
  actionText: {
    color: semantics.primary,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.base,
    textDecorationLine: "underline",
  },
})
