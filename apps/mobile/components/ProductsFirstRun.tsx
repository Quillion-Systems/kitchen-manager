import { fontSizes, mobileFonts, semantics } from "@kitchen-manager/design-tokens"
import { Barcode, Plus } from "lucide-react-native"
import { useState } from "react"
import { StyleSheet, Text, View, type ViewStyle } from "react-native"
import { Button } from "./Button"
import { Dialog } from "./Dialog"
import { Input } from "./Input"

// RN mirror of apps/web/src/components/products-first-run.tsx — what the
// Products page shows a household that has none yet: ways to add the first one,
// including a few staples in one tap.

export type ProductsFirstRunProps = {
  onAdd?: (name: string) => void
  onScan?: () => void
  // Staples offered in one tap.
  suggestions?: ReadonlyArray<string>
  style?: ViewStyle
}

const STAPLES = ["Milk", "Eggs", "Bread", "Rice", "Butter"]

export function ProductsFirstRun({
  onAdd,
  onScan,
  suggestions = STAPLES,
  style,
}: ProductsFirstRunProps) {
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState("")

  function submit() {
    const trimmed = name.trim()
    if (!trimmed) return
    setAdding(false)
    setName("")
    onAdd?.(trimmed)
  }

  return (
    <View style={[styles.root, style]}>
      <Text accessibilityRole="header" style={styles.title}>
        What's in your kitchen?
      </Text>
      <Text style={styles.text}>
        Start with something you buy every week. A name is enough; you can fill in the rest later.
      </Text>
      <View style={styles.actions}>
        {onAdd ? (
          <Button variant="accent" onPress={() => setAdding(true)}>
            <Plus size={16} color={semantics.accentForeground} strokeWidth={2} />
            <Text style={styles.addLabel}>Add a product</Text>
          </Button>
        ) : null}
        {onScan ? (
          <Button variant="white" onPress={onScan}>
            <Barcode size={16} color={semantics.foreground} strokeWidth={2} />
            <Text style={styles.scanLabel}>Scan a barcode</Text>
          </Button>
        ) : null}
      </View>
      {onAdd && suggestions.length ? (
        <View style={styles.staples}>
          <Text style={styles.staplesLabel}>Or add in one tap:</Text>
          {suggestions.map((staple) => (
            <Button
              key={staple}
              variant="soft"
              size="sm"
              accessibilityLabel={`Add ${staple}`}
              onPress={() => onAdd(staple)}
            >
              {staple}
            </Button>
          ))}
        </View>
      ) : null}

      <Dialog
        mode="modal"
        open={adding}
        title="Add a product"
        description="Just the name for now. Fill in the rest on its page."
        confirmLabel="Add product"
        confirmTone="primary"
        onConfirm={submit}
        onClose={() => setAdding(false)}
      >
        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Name</Text>
          <Input
            accessibilityLabel="Name"
            autoFocus
            value={name}
            onChangeText={setName}
            onSubmitEditing={submit}
            returnKeyType="done"
          />
        </View>
      </Dialog>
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
  field: { gap: 8 },
  fieldLabel: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.sm,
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
    gap: 8,
    justifyContent: "center",
    marginTop: 12,
  },
  staplesLabel: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
  },
  text: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.base,
    maxWidth: 360,
    textAlign: "center",
  },
  title: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes["2xl"],
    textAlign: "center",
  },
})
