import { fontSizes, mobileFonts, semantics } from "@kitchen-manager/design-tokens"
import type { ReactNode } from "react"
import { StyleSheet, Text, View, type ViewStyle } from "react-native"

// RN mirror of apps/web/src/components/empty-state.tsx — a dashed placeholder
// for a section with nothing in it ("No ingredients listed."). Keep the copy
// short; for a full-screen empty state with a call to action, compose your own.
//
// Children are always wrapped in a styled <Text>, so pass text (or nested
// <Text>, which inherits the style). Biome's raw-text rule doesn't know that,
// so callers wrap literals in a bare <Text>.
export type EmptyStateProps = {
  children: ReactNode
  style?: ViewStyle
}

export function EmptyState({ children, style }: EmptyStateProps) {
  return (
    <View style={[styles.box, style]}>
      <Text style={styles.text}>{children}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  box: {
    borderColor: semantics.input,
    borderRadius: 16,
    borderStyle: "dashed",
    borderWidth: 1,
    paddingHorizontal: 24,
    paddingVertical: 32,
  },
  text: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
    textAlign: "center",
  },
})
