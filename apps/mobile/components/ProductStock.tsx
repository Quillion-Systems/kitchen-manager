import { fontSizes, mobileFonts, primitives, semantics } from "@kitchen-manager/design-tokens"
import {
  Check,
  type LucideIcon,
  MapPin,
  PackageOpen,
  PencilLine,
  Plus,
  ShoppingCart,
  Utensils,
} from "lucide-react-native"
import type { ReactNode } from "react"
import { Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native"
import { Badge } from "./Badge"
import { IconButton } from "./IconButton"
import { useEaseRows } from "./motion"
import { type SwipeActions, SwipeRow } from "./SwipeRow"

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
  onAddToList?: () => void
  // Already on the shopping list, so the button says so instead.
  onList?: boolean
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
  onAddToList,
  onList = false,
  children,
  style,
  testID,
}: StockSummaryProps) {
  const soon = useFirst && useFirst.daysLeft >= 0 && useFirst.daysLeft <= 1
  const by = !useFirst
    ? null
    : useFirst.daysLeft < 0
      ? `Expired ${useFirst.date}`
      : `Use ${lotCount > 1 ? "some " : ""}by ${soon ? (useFirst.daysLeft ? "tomorrow, " : "today, ") : ""}${useFirst.date}`
  const detail = total
    ? [by, useFirst?.location].filter(Boolean).join(" · ") || null
    : hadStock
      ? "You used the last of it."
      : "Add your first purchase to track it."

  return (
    <View testID={testID} style={[styles.panel, style]}>
      <View accessible style={styles.facts}>
        <Text style={styles.total}>
          {total ?? (hadStock ? "None left" : "None yet")}
          {total && standardTotal ? (
            <Text style={styles.standard}>{`  ${standardTotal}`}</Text>
          ) : null}
        </Text>
        {detail ? <Text style={styles.detail}>{detail}</Text> : null}
      </View>
      {/* One bright button for the likely next step. The others match each other. */}
      <View style={styles.actions}>
        {total ? <PanelButton main icon={Utensils} label="Use some" onPress={onUse} /> : null}
        <PanelButton main={!total} icon={Plus} label="Add stock" onPress={onAdd} />
        {onAddToList ? (
          <PanelButton
            icon={onList ? Check : ShoppingCart}
            label={onList ? "On your list" : "Add to list"}
            onPress={onList ? undefined : onAddToList}
          />
        ) : null}
      </View>
      {children}
    </View>
  )
}

function PanelButton({
  main = false,
  icon: Icon,
  label,
  onPress,
}: {
  main?: boolean
  icon: LucideIcon
  label: string
  onPress?: () => void
}) {
  const color = main ? semantics.accentForeground : primitives.cream[50]
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !onPress }}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        main ? styles.buttonMain : styles.buttonQuiet,
        !onPress && styles.buttonDone,
        pressed && (main ? styles.pressed : styles.buttonQuietPressed),
      ]}
    >
      <Icon size={16} color={color} />
      <Text style={[styles.buttonLabel, { color }]}>{label}</Text>
    </Pressable>
  )
}

export type StockLotListProps = {
  lots: ReadonlyArray<StockLot>
  // Left out, unopened lots just show no button.
  onMarkOpened?: (lot: StockLot) => void
  // Changes how much there is, where it is or its date.
  onEdit?: (lot: StockLot) => void
  // What swiping a lot does on phones.
  swipe?: LotSwipe
  style?: ViewStyle
}

export type LotSwipe = (lot: StockLot) => SwipeActions

export function StockLotList({ lots, onMarkOpened, onEdit, swipe, style }: StockLotListProps) {
  useEaseRows(lots.map((lot) => lot.id))
  if (lots.length === 0) return null
  return (
    <View accessibilityRole="list" accessibilityLabel="Lots" style={[styles.list, style]}>
      {lots.map((lot, index) => (
        <View key={lot.id} style={index > 0 && styles.divider}>
          <SwipeRow {...swipe?.(lot)} style={styles.lotBack}>
            <LotRow lot={lot} onMarkOpened={onMarkOpened} onEdit={onEdit} />
          </SwipeRow>
        </View>
      ))}
    </View>
  )
}

function LotRow({
  lot,
  onMarkOpened,
  onEdit,
}: { lot: StockLot } & Pick<StockLotListProps, "onMarkOpened" | "onEdit">) {
  const place = lot.location ?? "No location"
  const meta = [lot.addedBy ? `Added by ${lot.addedBy}` : null, lot.price, lot.notes].filter(
    Boolean,
  )
  return (
    <View style={styles.lot}>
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
      {onEdit ? (
        <IconButton
          variant="ghost"
          size="sm"
          accessibilityLabel={`Edit ${lot.amount} in ${place}`}
          onPress={() => onEdit(lot)}
        >
          <PencilLine size={16} color={semantics.mutedForeground} />
        </IconButton>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  amount: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes.base,
    fontVariant: ["tabular-nums"],
  },
  button: {
    alignItems: "center",
    borderRadius: 999,
    flexDirection: "row",
    flexGrow: 1,
    gap: 8,
    height: 48,
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  buttonDone: { borderColor: "transparent" },
  buttonLabel: { fontFamily: mobileFonts.sansBold, fontSize: fontSizes.sm },
  buttonMain: { backgroundColor: semantics.accent, flexBasis: "100%" },
  buttonQuiet: { borderColor: "rgba(213,228,181,0.45)", borderWidth: 1.5 },
  buttonQuietPressed: { backgroundColor: primitives.forest[700] },
  detail: {
    color: primitives.cream[50],
    fontFamily: mobileFonts.sansRegular,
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
  facts: { gap: 4 },
  list: {
    backgroundColor: semantics.inputBackground,
    borderColor: semantics.border,
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
  },
  lot: { flexDirection: "row", gap: 12, paddingHorizontal: 16, paddingVertical: 12 },
  lotAmount: { width: 80 },
  lotBack: { backgroundColor: semantics.inputBackground },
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
  standard: {
    color: semantics.soft,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.base,
  },
  total: {
    color: semantics.accent,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes["4xl"],
    fontVariant: ["tabular-nums"],
  },
})
