import { fontSizes, mobileFonts, primitives, semantics } from "@kitchen-manager/design-tokens"
import { useState } from "react"
import { Pressable, StyleSheet, Text, View } from "react-native"

export type QuantityPadProps = {
  itemName?: string
  units?: ReadonlyArray<string>
  defaultUnit?: string
  defaultValue?: string
  defaultSaved?: boolean
  onSave?: (payload: { amount: number; unit: string }) => void
  testID?: string
}

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "Clear", "0", "⌫"] as const

// Screen readers would read "⌫" as a symbol name; give the utility keys words.
const KEY_LABELS: Partial<Record<(typeof KEYS)[number], string>> = {
  Clear: "Clear amount",
  "⌫": "Delete last digit",
}

export function QuantityPad({
  itemName = "Sourdough bread flour",
  units = ["g", "ml", "pcs", "oz"],
  defaultUnit = "g",
  defaultValue = "500",
  defaultSaved = false,
  onSave,
  testID,
}: QuantityPadProps) {
  const [raw, setRaw] = useState(defaultValue)
  const [unit, setUnit] = useState(defaultUnit)
  const [saved, setSaved] = useState(defaultSaved)

  function handleKey(key: (typeof KEYS)[number]) {
    if (saved) return
    if (key === "Clear") {
      setRaw("")
      return
    }
    if (key === "⌫") {
      setRaw((prev) => prev.slice(0, -1))
      return
    }
    if (raw.length >= 5) return
    setRaw(raw === "0" ? key : raw + key)
  }

  const numericAmount = Number(raw || "0")
  const canSave = numericAmount > 0

  function handleSave() {
    if (!canSave) return
    setSaved(true)
    onSave?.({ amount: numericAmount, unit })
  }

  return (
    <View testID={testID} style={styles.card}>
      <Text style={styles.eyebrow}>Quick entry · Pantry amount</Text>

      {saved ? (
        <View style={styles.saved}>
          <View style={styles.savedBadge}>
            <Text style={styles.savedBadgeText}>✓</Text>
          </View>
          <Text accessibilityRole="header" style={styles.savedTitle}>
            Updated pantry.
          </Text>
          <Text style={styles.savedBody}>
            {itemName} is now set to{" "}
            <Text style={styles.savedAmount}>
              {numericAmount} {unit}
            </Text>
            .
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setSaved(false)}
            style={({ pressed }) => [styles.adjust, pressed && styles.adjustPressed]}
          >
            <Text style={styles.adjustLabel}>Adjust amount</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <View style={styles.readout}>
            <Text style={styles.itemName}>{itemName}</Text>
            <View
              accessible
              accessibilityLabel={`${raw || "0"} ${unit}`}
              accessibilityLiveRegion="polite"
              style={styles.amountRow}
            >
              <Text style={styles.amount}>{raw || "0"}</Text>
              <Text style={styles.amountUnit}>{unit}</Text>
            </View>
            <View style={styles.units}>
              {units.map((u) => {
                const active = u === unit
                return (
                  <Pressable
                    key={u}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => setUnit(u)}
                    hitSlop={6}
                    style={[styles.unit, active ? styles.unitActive : styles.unitIdle]}
                  >
                    <Text style={[styles.unitLabel, active && styles.unitLabelActive]}>{u}</Text>
                  </Pressable>
                )
              })}
            </View>
          </View>

          <View style={styles.keys}>
            {KEYS.map((key) => {
              const isUtility = key === "Clear" || key === "⌫"
              return (
                <Pressable
                  key={key}
                  accessibilityRole="button"
                  accessibilityLabel={KEY_LABELS[key]}
                  onPress={() => handleKey(key)}
                  // active:scale-95 on web.
                  style={({ pressed }) => [
                    styles.key,
                    isUtility ? styles.keyUtility : styles.keyDigit,
                    pressed && styles.keyPressed,
                  ]}
                >
                  <Text style={isUtility ? styles.keyUtilityLabel : styles.keyDigitLabel}>
                    {key}
                  </Text>
                </Pressable>
              )
            })}
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !canSave }}
            disabled={!canSave}
            onPress={handleSave}
            style={({ pressed }) => [
              styles.save,
              pressed && styles.savePressed,
              !canSave && styles.saveDisabled,
            ]}
          >
            <Text style={styles.saveLabel}>Save to pantry</Text>
          </Pressable>
        </>
      )}
    </View>
  )
}

const tabular = ["tabular-nums"] as const

const styles = StyleSheet.create({
  adjust: {
    alignItems: "center",
    borderColor: primitives.forest[700],
    borderRadius: 999,
    borderWidth: 1.5,
    height: 56,
    justifyContent: "center",
    marginTop: 4,
  },
  adjustLabel: {
    color: primitives.cream[50],
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.base,
  },
  adjustPressed: { borderColor: semantics.soft },
  amount: {
    color: semantics.accent,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes["4xl"],
    fontVariant: [...tabular],
    letterSpacing: -0.8,
  },
  amountRow: {
    alignItems: "baseline",
    flexDirection: "row",
    gap: 6,
    justifyContent: "center",
    paddingVertical: 4,
  },
  amountUnit: {
    color: semantics.soft,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.md,
  },
  card: {
    backgroundColor: semantics.primary,
    borderRadius: 24,
    gap: 16,
    padding: 20,
    width: "100%",
  },
  eyebrow: {
    color: primitives.forest[400],
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.xs,
    letterSpacing: 0.72,
    textTransform: "uppercase",
  },
  itemName: {
    color: semantics.soft,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.sm,
    textAlign: "center",
  },
  key: {
    alignItems: "center",
    borderRadius: 20,
    // Three columns with two 10px gaps.
    flexBasis: "30%",
    flexGrow: 1,
    height: 56,
    justifyContent: "center",
  },
  keyDigit: { backgroundColor: semantics.foreground },
  keyDigitLabel: {
    color: primitives.cream[50],
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.lg,
    fontVariant: [...tabular],
  },
  keyPressed: { opacity: 0.85, transform: [{ scale: 0.95 }] },
  keys: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  keyUtility: { backgroundColor: "transparent" },
  keyUtilityLabel: {
    color: semantics.soft,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.sm,
  },
  readout: { alignItems: "center", gap: 8 },
  save: {
    alignItems: "center",
    backgroundColor: semantics.accent,
    borderRadius: 999,
    height: 48,
    justifyContent: "center",
    width: "100%",
  },
  saveDisabled: { opacity: 0.5 },
  saveLabel: {
    color: semantics.accentForeground,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.base,
  },
  savePressed: { backgroundColor: primitives.lime[600] },
  saved: { gap: 14, paddingVertical: 24 },
  savedAmount: {
    color: semantics.accent,
    fontFamily: mobileFonts.sansBold,
    fontVariant: [...tabular],
  },
  savedBadge: {
    alignItems: "center",
    backgroundColor: semantics.accent,
    borderRadius: 20,
    height: 64,
    justifyContent: "center",
    width: 64,
  },
  savedBadgeText: {
    color: semantics.primary,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes["4xl"],
  },
  savedBody: {
    color: semantics.soft,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
  },
  savedTitle: {
    color: primitives.cream[50],
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes["3xl"],
    letterSpacing: -0.64,
    lineHeight: fontSizes["3xl"] * 1.25,
  },
  unit: {
    alignItems: "center",
    borderRadius: 999,
    height: 32,
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  unitActive: { backgroundColor: semantics.accent },
  unitIdle: { backgroundColor: semantics.foreground },
  unitLabel: {
    color: semantics.soft,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.xs,
  },
  unitLabelActive: { color: semantics.accentForeground },
  units: { flexDirection: "row", flexWrap: "wrap", gap: 6, justifyContent: "center" },
})
