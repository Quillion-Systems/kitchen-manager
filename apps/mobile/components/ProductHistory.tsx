import { fontSizes, mobileFonts, primitives, semantics } from "@kitchen-manager/design-tokens"
import {
  ArrowRight,
  type LucideIcon,
  MapPin,
  PackageOpen,
  PencilLine,
  Trash2,
  Utensils,
} from "lucide-react-native"
import { StyleSheet, Text, View, type ViewStyle } from "react-native"
import { Button } from "./Button"
import { EmptyState } from "./EmptyState"

// RN mirror of apps/web/src/components/product-history.tsx — a product's recent
// stock changes, newest first. Compact on purpose: the full history opens
// separately through `onViewAll`. The kinds match the inventory log ("adjusted"
// is a corrected amount).

export type ProductHistoryEvent = {
  id: string
  kind: "used" | "wasted" | "adjusted" | "moved" | "opened"
  // "Used ½ jar"
  label: string
  // "Spoiled", "Fridge to Freezer"
  detail?: string | null
  // "Fri, Dec 25"
  when: string
  by?: string | null
}

export type ProductHistoryProps = {
  events: ReadonlyArray<ProductHistoryEvent>
  limit?: number
  onViewAll?: () => void
  style?: ViewStyle
}

const KIND_ICON: Record<ProductHistoryEvent["kind"], LucideIcon> = {
  used: Utensils,
  wasted: Trash2,
  adjusted: PencilLine,
  moved: MapPin,
  opened: PackageOpen,
}

export function ProductHistory({ events, limit = 5, onViewAll, style }: ProductHistoryProps) {
  if (events.length === 0) {
    return (
      <EmptyState style={style}>
        <Text>Nothing logged yet. Uses, moves and waste show up here.</Text>
      </EmptyState>
    )
  }
  return (
    <View style={[styles.root, style]}>
      <View accessibilityRole="list" style={styles.list}>
        {events.slice(0, limit).map((event) => {
          const Icon = KIND_ICON[event.kind]
          const wasted = event.kind === "wasted"
          return (
            <View key={event.id} accessible style={styles.row}>
              <View style={[styles.icon, wasted && styles.iconWasted]}>
                <Icon size={16} color={wasted ? primitives.rust[700] : semantics.primary} />
              </View>
              <View style={styles.body}>
                <Text style={styles.label}>
                  {event.label}
                  {event.detail ? <Text style={styles.detail}>{` · ${event.detail}`}</Text> : null}
                </Text>
                <Text style={styles.when}>
                  {[event.when, event.by].filter(Boolean).join(" · ")}
                </Text>
              </View>
            </View>
          )
        })}
      </View>
      {onViewAll ? (
        <View style={styles.viewAll}>
          <Button variant="ghost" size="sm" onPress={onViewAll}>
            <Text style={styles.viewAllLabel}>View all history</Text>
            <ArrowRight size={16} color={semantics.primary} />
          </Button>
        </View>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  body: { flex: 1, minWidth: 0 },
  detail: { color: semantics.mutedForeground, fontFamily: mobileFonts.sansRegular },
  icon: {
    alignItems: "center",
    backgroundColor: semantics.soft,
    borderRadius: 999,
    height: 32,
    justifyContent: "center",
    width: 32,
  },
  iconWasted: { backgroundColor: primitives.rust[300] },
  label: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.sm,
  },
  list: { gap: 12 },
  root: { gap: 16 },
  row: { alignItems: "center", flexDirection: "row", gap: 12 },
  viewAll: { alignSelf: "flex-start" },
  viewAllLabel: {
    color: semantics.primary,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.sm,
  },
  when: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.xs,
  },
})
