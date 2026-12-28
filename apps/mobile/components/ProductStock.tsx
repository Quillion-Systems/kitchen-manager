import { fontSizes, mobileFonts, primitives, semantics } from "@kitchen-manager/design-tokens"
import { MapPin, PackageOpen, Plus, Utensils } from "lucide-react-native"
import type { ReactNode } from "react"
import { Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native"
import { Badge } from "./Badge"
import { Button } from "./Button"

// RN mirror of apps/web/src/components/product-stock.tsx — what's on hand of one
// product. `StockSummary` is the dark panel with the total, what to use first,
// and the actions; `StockLotList` is the purchases underneath, one row per lot.
// Amounts, dates and prices arrive as display text ("½ jar", "Dec 30",
// "$3.79"): the caller already has the unit conversions and the currency.

export type StockLot = {
  id: string
  // "½ jar"
  amount: string
  // The same amount in a standard unit, when the product converts ("200 g").
  standardAmount?: string | null
  location?: string | null
  // Left out for lots that don't expire. `daysLeft` is negative once expired.
  expires?: { date: string; daysLeft: number } | null
  // "Dec 25"; set once the lot is opened.
  openedOn?: string | null
  addedBy?: string | null
  price?: string | null
  notes?: string | null
}

// How close to its date a lot starts to stand out.
export const SOON_DAYS = 7

export function expiryText(daysLeft: number): string {
  if (daysLeft < 0) return "Expired"
  if (daysLeft === 0) return "Today"
  if (daysLeft === 1) return "Tomorrow"
  return `In ${daysLeft} days`
}

export function Expiry({ expires }: { expires?: StockLot["expires"] }) {
  if (!expires) return <Text style={styles.noExpiry}>No expiry</Text>
  if (expires.daysLeft > SOON_DAYS) return <Text style={styles.expiry}>{expires.date}</Text>
  return (
    <Badge variant={expires.daysLeft < 0 ? "danger" : "warning"} dot>
      {expiryText(expires.daysLeft)}
    </Badge>
  )
}

export type StockSummaryProps = {
  // "4½ jars"; null when there's nothing on hand.
  total: string | null
  // "1.8 kg"
  standardTotal?: string | null
  lotCount?: number
  // The lot that expires soonest.
  useFirst?: { date: string; daysLeft: number; location?: string | null } | null
  // Whether the product was ever in stock, so an empty panel can say "None left"
  // rather than "None yet".
  hadStock?: boolean
  onUse?: () => void
  onAdd?: () => void
  // Usually the lots, on a white card inside the panel.
  children?: ReactNode
  style?: ViewStyle
  testID?: string
}

export function StockSummary({
  total,
  standardTotal,
  lotCount = 0,
  useFirst,
  hadStock = false,
  onUse,
  onAdd,
  children,
  style,
  testID,
}: StockSummaryProps) {
  const lots = `${lotCount} ${lotCount === 1 ? "lot" : "lots"}`
  const detail = total
    ? standardTotal
      ? `${standardTotal} in ${lots}`
      : `In ${lots}`
    : hadStock
      ? "You used the last of it."
      : "Add your first purchase to track it."

  return (
    <View testID={testID} style={[styles.panel, style]}>
      <View style={styles.facts}>
        <View accessible style={styles.fact}>
          <Text style={styles.factLabel}>On hand</Text>
          <Text style={styles.total}>{total ?? (hadStock ? "None left" : "None yet")}</Text>
          <Text style={styles.factDetail}>{detail}</Text>
        </View>
        {total && useFirst ? (
          <View accessible style={styles.fact}>
            <Text style={styles.factLabel}>Use first</Text>
            <Text style={styles.useFirst}>{useFirst.date}</Text>
            <Text style={styles.factDetail}>
              {[expiryText(useFirst.daysLeft), useFirst.location].filter(Boolean).join(" · ")}
            </Text>
          </View>
        ) : null}
      </View>
      <View style={styles.actions}>
        {total ? (
          <View style={styles.action}>
            <Button variant="accent" onPress={onUse}>
              <Utensils size={16} color={semantics.accentForeground} />
              <Text style={styles.actionLabel}>Use some</Text>
            </Button>
          </View>
        ) : null}
        <View style={styles.action}>
          <Button variant={total ? "soft" : "accent"} onPress={onAdd}>
            <Plus size={16} color={total ? semantics.softForeground : semantics.accentForeground} />
            <Text style={[styles.actionLabel, total ? styles.actionLabelSoft : null]}>
              Add stock
            </Text>
          </Button>
        </View>
      </View>
      {children}
    </View>
  )
}

export type StockLotListProps = {
  lots: ReadonlyArray<StockLot>
  // Left out, unopened lots just show no button.
  onMarkOpened?: (lot: StockLot) => void
  style?: ViewStyle
}

export function StockLotList({ lots, onMarkOpened, style }: StockLotListProps) {
  if (lots.length === 0) return null
  return (
    <View accessibilityRole="list" accessibilityLabel="Lots" style={[styles.list, style]}>
      {lots.map((lot, index) => (
        <LotRow key={lot.id} lot={lot} first={index === 0} onMarkOpened={onMarkOpened} />
      ))}
    </View>
  )
}

function LotRow({
  lot,
  first,
  onMarkOpened,
}: {
  lot: StockLot
  first: boolean
  onMarkOpened?: (lot: StockLot) => void
}) {
  const place = lot.location ?? "No location"
  const meta = [lot.addedBy ? `Added by ${lot.addedBy}` : null, lot.price, lot.notes].filter(
    Boolean,
  )
  return (
    <View style={[styles.lot, !first && styles.divider]}>
      <View style={styles.lotAmount}>
        <Text style={styles.amount}>{lot.amount}</Text>
        {lot.standardAmount ? <Text style={styles.small}>{lot.standardAmount}</Text> : null}
      </View>
      <View style={styles.lotBody}>
        <View style={styles.place}>
          <MapPin size={14} color={primitives.forest[700]} />
          <Text numberOfLines={1} style={styles.placeLabel}>
            {place}
          </Text>
        </View>
        {meta.length ? <Text style={styles.small}>{meta.join(" · ")}</Text> : null}
        <View style={styles.lotStatus}>
          <Expiry expires={lot.expires} />
          {lot.openedOn ? (
            <View style={styles.opened}>
              <PackageOpen size={14} color={semantics.mutedForeground} />
              <Text style={styles.small}>{`Opened ${lot.openedOn}`}</Text>
            </View>
          ) : onMarkOpened ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Mark ${lot.amount} in ${place} opened`}
              hitSlop={6}
              onPress={() => onMarkOpened(lot)}
              style={({ pressed }) => [styles.markOpened, pressed && styles.pressed]}
            >
              <Text style={styles.markOpenedLabel}>Mark opened</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  // Grows to share the row, and wraps to full width when two don't fit.
  action: { flexBasis: 128, flexGrow: 1 },
  actionLabel: {
    color: semantics.accentForeground,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.sm,
  },
  actionLabelSoft: { color: semantics.softForeground, fontFamily: mobileFonts.sansSemibold },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  amount: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes.base,
    fontVariant: ["tabular-nums"],
  },
  divider: { borderTopColor: semantics.border, borderTopWidth: 1 },
  expiry: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansMedium,
    fontSize: fontSizes.sm,
    fontVariant: ["tabular-nums"],
  },
  fact: { gap: 4 },
  factDetail: {
    color: semantics.soft,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
    fontVariant: ["tabular-nums"],
  },
  factLabel: {
    color: semantics.soft,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
  },
  facts: {
    alignItems: "flex-end",
    columnGap: 40,
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: 16,
  },
  list: {
    backgroundColor: semantics.inputBackground,
    borderColor: semantics.border,
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
  },
  lot: { flexDirection: "row", gap: 12, paddingHorizontal: 16, paddingVertical: 12 },
  lotAmount: { width: 80 },
  lotBody: { flex: 1, gap: 4, minWidth: 0 },
  lotStatus: {
    alignContent: "center",
    alignItems: "center",
    columnGap: 12,
    flexDirection: "row",
    flexWrap: "wrap",
    minHeight: 36,
    rowGap: 4,
  },
  markOpened: { justifyContent: "center", minHeight: 36 },
  markOpenedLabel: {
    color: semantics.primary,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.xs,
    textDecorationLine: "underline",
  },
  noExpiry: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
  },
  opened: { alignItems: "center", flexDirection: "row", gap: 4 },
  panel: { backgroundColor: semantics.primary, borderRadius: 24, gap: 20, padding: 20 },
  place: { alignItems: "center", flexDirection: "row", gap: 4 },
  placeLabel: {
    color: semantics.foreground,
    flexShrink: 1,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.sm,
  },
  pressed: { opacity: 0.6 },
  small: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.xs,
    fontVariant: ["tabular-nums"],
  },
  total: {
    color: semantics.accent,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes["4xl"],
    fontVariant: ["tabular-nums"],
  },
  useFirst: {
    color: primitives.cream[50],
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes.xl,
    fontVariant: ["tabular-nums"],
  },
})
