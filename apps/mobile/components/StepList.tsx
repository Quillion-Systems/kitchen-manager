import { fontSizes, lineHeights, mobileFonts, semantics } from "@kitchen-manager/design-tokens"
import type { ReactNode } from "react"
import { StyleSheet, Text, View, type ViewStyle } from "react-native"

// RN mirror of apps/web/src/components/step-list.tsx — a numbered list of
// instructions: a filled number badge beside each step's text. Used for recipe
// methods; fits any "do this, then this" content.
export type StepListItem = {
  id: string
  content: ReactNode
}

export type StepListProps = {
  steps: StepListItem[]
  // The first step's number, when a method is split into sections.
  start?: number
  style?: ViewStyle
}

export function StepList({ steps, start = 1, style }: StepListProps) {
  return (
    <View accessibilityRole="list" style={[styles.list, style]}>
      {steps.map((step, index) => (
        <View key={step.id} style={styles.item}>
          {/* Hidden from screen readers like web's aria-hidden badge; the
              number is folded into the step's own label instead. */}
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={styles.badge}
          >
            <Text style={styles.number}>{start + index}</Text>
          </View>
          <View
            style={styles.content}
            accessible
            accessibilityLabel={stepLabel(step, start + index)}
          >
            {typeof step.content === "string" ? (
              <Text style={styles.text}>{step.content}</Text>
            ) : (
              step.content
            )}
          </View>
        </View>
      ))}
    </View>
  )
}

// Only string content gets an explicit label; for custom nodes we let RN read
// the children and lose the number, rather than guess at their text.
function stepLabel(step: StepListItem, n: number) {
  return typeof step.content === "string" ? `Step ${n}. ${step.content}` : undefined
}

const styles = StyleSheet.create({
  list: { gap: 16 },
  item: { flexDirection: "row", gap: 12 },
  badge: {
    alignItems: "center",
    backgroundColor: semantics.primary,
    borderRadius: 999,
    flexShrink: 0,
    height: 32,
    justifyContent: "center",
    width: 32,
  },
  number: {
    color: semantics.accent,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.sm,
  },
  content: { flex: 1, minWidth: 0, paddingTop: 4 },
  text: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
    lineHeight: fontSizes.sm * lineHeights.relaxed,
  },
})
