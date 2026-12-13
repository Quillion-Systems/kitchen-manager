import {
  fontSizes,
  lineHeights,
  mobileFonts,
  primitives,
  semantics,
} from "@kitchen-manager/design-tokens"
import { Check } from "lucide-react-native"
import { useState } from "react"
import { Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native"

// RN mirror of apps/web/src/components/checklist.tsx — a titled checklist with
// an "N of M done" progress bar. Like web it is uncontrolled: `items[].checked`
// seeds local state and `onToggle` reports each change.
//
// Web hand-rolls its box (rounder than Checkbox, with a hover row) rather than
// reusing Checkbox, so this does the same to keep the two visually in step.

export type ChecklistItem = {
  id: string
  label: string
  checked?: boolean
}

export type ChecklistProps = {
  eyebrow?: string
  items: ReadonlyArray<ChecklistItem>
  onToggle?: (id: string, nextChecked: boolean) => void
  style?: ViewStyle
}

export function Checklist({
  eyebrow = "Checklist · Sunday meal prep",
  items: initialItems,
  onToggle,
  style,
}: ChecklistProps) {
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(initialItems.map((item) => [item.id, !!item.checked])),
  )

  const total = initialItems.length
  const doneCount = initialItems.filter((item) => checkedMap[item.id]).length
  const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0

  function toggle(id: string) {
    const next = !checkedMap[id]
    setCheckedMap((prev) => ({ ...prev, [id]: next }))
    onToggle?.(id, next)
  }

  return (
    <View style={[styles.card, style]}>
      {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}

      <View style={styles.progress}>
        <View style={styles.progressText}>
          <Text style={styles.done}>
            {doneCount} of {total} done
          </Text>
          <Text style={styles.pct}>{pct}%</Text>
        </View>
        <View
          accessibilityRole="progressbar"
          accessibilityLabel={`${doneCount} of ${total} done`}
          accessibilityValue={{ min: 0, max: 100, now: pct }}
          style={styles.track}
        >
          <View style={[styles.fill, { width: `${pct}%` }]} />
        </View>
      </View>

      <View style={styles.items}>
        {initialItems.map((item) => {
          const checked = !!checkedMap[item.id]
          return (
            <Pressable
              key={item.id}
              accessibilityRole="checkbox"
              accessibilityState={{ checked }}
              accessibilityLabel={item.label}
              onPress={() => toggle(item.id)}
              style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
            >
              <View style={[styles.box, checked ? styles.boxOn : styles.boxOff]}>
                {checked ? <Check size={14} color={semantics.accent} strokeWidth={2.75} /> : null}
              </View>
              <Text style={[styles.label, checked ? styles.labelOn : styles.labelOff]}>
                {item.label}
              </Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: semantics.surface,
    borderColor: semantics.border,
    borderRadius: 24,
    borderWidth: 1,
    gap: 16,
    padding: 20,
    width: "100%",
  },
  eyebrow: {
    color: primitives.forest[700],
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.xs,
    // letterSpacing is dp in RN, so the design's 0.06em is scaled by size.
    letterSpacing: fontSizes.xs * 0.06,
    textTransform: "uppercase",
  },
  progress: { gap: 8 },
  progressText: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    justifyContent: "space-between",
  },
  done: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.sm,
    fontVariant: ["tabular-nums"],
  },
  pct: {
    color: primitives.forest[700],
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
    fontVariant: ["tabular-nums"],
  },
  track: {
    backgroundColor: semantics.muted,
    borderRadius: 999,
    height: 8,
    overflow: "hidden",
    width: "100%",
  },
  fill: { backgroundColor: semantics.primary, borderRadius: 999, height: "100%" },
  items: { gap: 4 },
  row: {
    alignItems: "center",
    borderRadius: 16,
    flexDirection: "row",
    gap: 14,
    minHeight: 56,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  rowPressed: { backgroundColor: semantics.background },
  box: {
    alignItems: "center",
    borderRadius: 8,
    borderWidth: 1.5,
    flexShrink: 0,
    height: 24,
    justifyContent: "center",
    width: 24,
  },
  boxOn: { backgroundColor: semantics.primary, borderColor: semantics.primary },
  boxOff: { backgroundColor: semantics.inputBackground, borderColor: semantics.input },
  label: {
    flex: 1,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
    lineHeight: fontSizes.sm * lineHeights.snug,
  },
  labelOn: { color: semantics.mutedForeground, textDecorationLine: "line-through" },
  labelOff: { color: semantics.foreground },
})
