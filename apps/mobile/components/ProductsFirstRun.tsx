import { fontSizes, mobileFonts, semantics } from "@kitchen-manager/design-tokens"
import { Barcode, Plus, Refrigerator } from "lucide-react-native"
import { StyleSheet, Text, View, type ViewStyle } from "react-native"
import { Button } from "./Button"

// RN mirror of apps/web/src/components/products-first-run.tsx — what Pantry shows
// a household that has nothing in it yet: the ways to add the first thing,
// including a few staples to start from.

export type ProductsFirstRunProps = {
  // Opens the add form. A staple opens it filled in, to say how much there is.
  onNew: (name: string) => void
  onScan?: () => void
  // Staples to start from.
  suggestions?: ReadonlyArray<string>
  style?: ViewStyle
}

const STAPLES = ["Milk", "Eggs", "Bread", "Rice", "Butter"]

export function ProductsFirstRun({
  onNew,
  onScan,
  suggestions = STAPLES,
  style,
}: ProductsFirstRunProps) {
  return (
    <View style={[styles.root, style]}>
      <View style={styles.icon}>
        <Refrigerator size={28} color={semantics.primary} />
      </View>
      <Text accessibilityRole="header" style={styles.title}>
        What's in your kitchen?
      </Text>
      <Text style={styles.text}>Start with something you buy every week.</Text>
      <View style={styles.actions}>
        <Button variant="accent" accessibilityLabel="Add an item" onPress={() => onNew("")}>
          <Plus size={16} color={semantics.accentForeground} strokeWidth={2} />
          <Text style={styles.addLabel}>Add an item</Text>
        </Button>
        {onScan ? (
          <Button variant="white" accessibilityLabel="Scan a barcode" onPress={onScan}>
            <Barcode size={16} color={semantics.foreground} strokeWidth={2} />
            <Text style={styles.scanLabel}>Scan a barcode</Text>
          </Button>
        ) : null}
      </View>
      {suggestions.length ? (
        <View style={styles.staples}>
          <Text style={styles.staplesLabel}>Or start with one of these</Text>
          {suggestions.map((staple) => (
            <Button
              key={staple}
              variant="soft"
              size="sm"
              accessibilityLabel={`Add ${staple}`}
              onPress={() => onNew(staple)}
            >
              {staple}
            </Button>
          ))}
        </View>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    justifyContent: "center",
    marginTop: 8,
  },
  addLabel: {
    color: semantics.accentForeground,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.base,
  },
  icon: {
    alignItems: "center",
    backgroundColor: semantics.soft,
    borderRadius: 999,
    height: 64,
    justifyContent: "center",
    marginBottom: 4,
    width: 64,
  },
  root: {
    alignItems: "center",
    borderColor: semantics.input,
    borderRadius: 24,
    borderStyle: "dashed",
    borderWidth: 1,
    gap: 12,
    paddingHorizontal: 24,
    paddingVertical: 56,
  },
  scanLabel: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.base,
  },
  staples: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    justifyContent: "center",
    marginTop: 20,
  },
  staplesLabel: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
    paddingBottom: 4,
    textAlign: "center",
    width: "100%",
  },
  text: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.base,
    textAlign: "center",
  },
  title: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes["2xl"],
    textAlign: "center",
  },
})
