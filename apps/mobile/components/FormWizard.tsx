import { fontSizes, mobileFonts, primitives, semantics } from "@kitchen-manager/design-tokens"
import { Check } from "lucide-react-native"
import { useState } from "react"
import { Pressable, StyleSheet, Text, View } from "react-native"
import { Button } from "./Button"
import { Stepper } from "./Stepper"

export type WizardStorageOption = {
  id: string
  label: string
  note: string
}

export type WizardGroceryItem = {
  id: string
  name: string
  qty: number
  unit: string
}

export type FormWizardProps = {
  locations: ReadonlyArray<WizardStorageOption>
  initialItems: ReadonlyArray<WizardGroceryItem>
  defaultStep?: 1 | 2 | 3
  defaultCompleted?: boolean
  onComplete?: (payload: { locationId: string; items: ReadonlyArray<WizardGroceryItem> }) => void
  testID?: string
}

const STEP_LABELS = ["Storage", "Items", "Review"] as const

export function FormWizard({
  locations,
  initialItems,
  defaultStep = 1,
  defaultCompleted = false,
  onComplete,
  testID,
}: FormWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3>(defaultStep)
  const [completed, setCompleted] = useState(defaultCompleted)
  const [locationId, setLocationId] = useState(locations[0]?.id ?? "")
  const [items, setItems] = useState<WizardGroceryItem[]>(() => [...initialItems])

  const selectedLocation = locations.find((l) => l.id === locationId) ?? locations[0]

  function updateQty(id: string, nextQty: number) {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, qty: Math.max(0, nextQty) } : item)),
    )
  }

  function handleNext() {
    if (step === 1) setStep(2)
    else if (step === 2) setStep(3)
    else {
      setCompleted(true)
      onComplete?.({ locationId, items })
    }
  }

  function handleReset() {
    setStep(1)
    setCompleted(false)
    setItems([...initialItems])
  }

  return (
    <View testID={testID} style={styles.card}>
      {/* Step indicator. The connector bars are sm:+ only on web, so they're
          dropped here; three labelled dots fit a phone row on their own. */}
      <View style={styles.steps}>
        {STEP_LABELS.map((label, idx) => {
          const num = idx + 1
          const past = completed || num < step
          const current = !completed && num === step
          const on = past || current
          return (
            <View
              key={label}
              accessible
              accessibilityLabel={`Step ${num}, ${label}${past ? ", done" : current ? ", current" : ""}`}
              style={styles.stepItem}
            >
              <View style={[styles.stepDot, on ? styles.stepDotOn : styles.stepDotOff]}>
                {past ? (
                  <Check size={16} color={semantics.accent} strokeWidth={2.75} />
                ) : (
                  <Text style={[styles.stepNum, on ? styles.stepNumOn : styles.stepNumOff]}>
                    {num}
                  </Text>
                )}
              </View>
              <Text style={[styles.stepLabel, !on && styles.stepLabelOff]}>{label}</Text>
            </View>
          )
        })}
      </View>

      <View style={styles.body}>
        {completed ? (
          <View style={styles.done}>
            <View style={styles.doneBadge}>
              <Text style={styles.doneBadgeText}>✓</Text>
            </View>
            <Text accessibilityRole="header" style={styles.doneTitle}>
              Pantry restocked.
            </Text>
            <Text style={styles.doneBody}>
              Added {items.length} grocery items into {selectedLocation?.label}.
            </Text>
            <View style={styles.doneAction}>
              <Button variant="secondary" size="md" onPress={handleReset}>
                Log more groceries
              </Button>
            </View>
          </View>
        ) : step === 1 ? (
          <>
            <Text accessibilityRole="header" style={styles.heading}>
              Where are you putting groceries away?
            </Text>
            <View accessibilityRole="radiogroup" style={styles.locations}>
              {locations.map((loc) => {
                const active = loc.id === locationId
                return (
                  <Pressable
                    key={loc.id}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: active }}
                    onPress={() => setLocationId(loc.id)}
                    style={({ pressed }) => [
                      styles.location,
                      active ? styles.locationActive : styles.locationIdle,
                      pressed && !active && styles.locationPressed,
                    ]}
                  >
                    <View style={[styles.radio, active ? styles.radioOn : styles.radioOff]}>
                      {active ? <View style={styles.radioDot} /> : null}
                    </View>
                    <View style={styles.locationText}>
                      <Text numberOfLines={1} style={styles.locationLabel}>
                        {loc.label}
                      </Text>
                      <Text numberOfLines={1} style={styles.locationNote}>
                        {loc.note}
                      </Text>
                    </View>
                  </Pressable>
                )
              })}
            </View>
          </>
        ) : step === 2 ? (
          <>
            <Text accessibilityRole="header" style={styles.heading}>
              What did you pick up?
            </Text>
            <View>
              {items.map((item, idx) => (
                <View key={item.id} style={[styles.itemRow, idx > 0 && styles.divider]}>
                  <Text style={styles.itemName}>{item.name}</Text>
                  <View style={styles.itemControls}>
                    <Text style={styles.itemQty}>
                      {item.qty} {item.unit}
                    </Text>
                    <Stepper
                      value={item.qty}
                      min={0}
                      onChange={(next) => updateQty(item.id, next)}
                      decrementLabel={`Decrease ${item.name}`}
                      incrementLabel={`Increase ${item.name}`}
                    />
                  </View>
                </View>
              ))}
            </View>
          </>
        ) : (
          <>
            <Text accessibilityRole="header" style={styles.heading}>
              Check and confirm
            </Text>
            <View>
              <View style={styles.reviewRow}>
                <Text style={styles.reviewTerm}>Storage location</Text>
                <Text style={styles.reviewLocation}>{selectedLocation?.label}</Text>
              </View>
              {items.map((item) => (
                <View key={item.id} style={[styles.reviewRow, styles.divider]}>
                  <Text style={styles.reviewTerm}>{item.name}</Text>
                  <Text style={styles.reviewQty}>
                    {item.qty} {item.unit}
                  </Text>
                </View>
              ))}
            </View>
          </>
        )}
      </View>

      {!completed ? (
        <View style={styles.footer}>
          <Button
            variant="white"
            size="md"
            disabled={step === 1}
            onPress={() => setStep((s) => (s === 3 ? 2 : 1))}
          >
            Back
          </Button>
          <Button variant="primary" size="md" onPress={handleNext}>
            {step === 3 ? "Add to pantry" : "Continue"}
          </Button>
        </View>
      ) : null}
    </View>
  )
}

const tabular = ["tabular-nums"] as const

const styles = StyleSheet.create({
  body: {
    backgroundColor: semantics.inputBackground,
    borderColor: semantics.border,
    borderRadius: 24,
    borderWidth: 1,
    gap: 14,
    minHeight: 240,
    padding: 16,
  },
  card: {
    backgroundColor: semantics.surface,
    borderColor: semantics.border,
    borderRadius: 24,
    borderWidth: 1,
    gap: 16,
    padding: 20,
    width: "100%",
  },
  divider: { borderTopColor: semantics.muted, borderTopWidth: 1 },
  done: {
    alignItems: "center",
    flex: 1,
    gap: 10,
    justifyContent: "center",
    paddingVertical: 16,
  },
  doneAction: { marginTop: 4 },
  doneBadge: {
    alignItems: "center",
    backgroundColor: semantics.accent,
    borderRadius: 18,
    height: 56,
    justifyContent: "center",
    width: 56,
  },
  doneBadgeText: {
    color: semantics.accentForeground,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes.xl,
  },
  doneBody: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
    textAlign: "center",
  },
  doneTitle: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes.xl,
    letterSpacing: -0.48,
    textAlign: "center",
  },
  footer: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
  },
  heading: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes.lg,
    letterSpacing: -0.4,
  },
  itemControls: { alignItems: "center", flexDirection: "row", gap: 12 },
  itemName: {
    color: semantics.foreground,
    flexShrink: 1,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.base,
  },
  itemQty: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.sm,
    fontVariant: [...tabular],
    minWidth: 56,
    textAlign: "right",
  },
  itemRow: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    justifyContent: "space-between",
    paddingVertical: 10,
  },
  location: {
    alignItems: "center",
    borderRadius: 16,
    borderWidth: 1.5,
    flexDirection: "row",
    gap: 12,
    minHeight: 64,
    padding: 14,
  },
  locationActive: { backgroundColor: semantics.surface, borderColor: semantics.primary },
  locationIdle: { backgroundColor: "transparent", borderColor: semantics.border },
  locationLabel: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.sm,
  },
  locationNote: {
    color: primitives.forest[700],
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.xs,
  },
  locationPressed: { backgroundColor: semantics.surface },
  locations: { gap: 10 },
  locationText: { flex: 1, gap: 2, minWidth: 0 },
  radio: {
    alignItems: "center",
    borderRadius: 999,
    borderWidth: 2,
    height: 20,
    justifyContent: "center",
    width: 20,
  },
  radioDot: { backgroundColor: semantics.primary, borderRadius: 999, height: 10, width: 10 },
  radioOff: { borderColor: semantics.input },
  radioOn: { borderColor: semantics.primary },
  reviewLocation: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.sm,
  },
  reviewQty: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.sm,
    fontVariant: [...tabular],
  },
  reviewRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
    paddingVertical: 8,
  },
  reviewTerm: {
    color: primitives.forest[700],
    flexShrink: 1,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
  },
  stepDot: {
    alignItems: "center",
    borderRadius: 999,
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  stepDotOff: { backgroundColor: semantics.muted },
  stepDotOn: { backgroundColor: semantics.primary },
  stepItem: { alignItems: "center", flexDirection: "row", gap: 10 },
  stepLabel: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.sm,
  },
  stepLabelOff: { color: semantics.mutedForeground },
  stepNum: {
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.sm,
    fontVariant: [...tabular],
  },
  stepNumOff: { color: primitives.forest[700] },
  stepNumOn: { color: semantics.accent },
  steps: { alignItems: "center", flexDirection: "row", flexWrap: "wrap", gap: 10 },
})
