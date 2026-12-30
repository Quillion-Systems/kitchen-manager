import { fontSizes, mobileFonts, primitives, semantics } from "@kitchen-manager/design-tokens"
import type { ReactNode } from "react"
import { Pressable, StyleSheet, Text, View } from "react-native"
import { FadeIn } from "./motion"

// RN mirror of apps/web/src/components/suggestions.tsx — matches under a field
// while someone types. Put it right after the field: it takes no room and floats
// over what comes next, so nothing moves.
export type SuggestionsProps = {
  label: string
  open: boolean
  children: ReactNode
}

export function Suggestions({ label, open, children }: SuggestionsProps) {
  return (
    <View style={styles.anchor}>
      {open ? (
        <FadeIn from={{ y: -6 }} style={styles.list}>
          <Text style={styles.label}>{label}</Text>
          {children}
        </FadeIn>
      ) : null}
    </View>
  )
}

export type SuggestionProps = {
  media: ReactNode
  // The first line. Goes inside a Text.
  children: ReactNode
  // A quieter line under it.
  under?: string | null
  detail?: string
  strong?: boolean
  onSelect: () => void
}

export function Suggestion({
  media,
  children,
  under,
  detail,
  strong = false,
  onSelect,
}: SuggestionProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onSelect}
      style={({ pressed }) => [styles.option, pressed && styles.pressed]}
    >
      {media}
      <View style={styles.text}>
        <Text numberOfLines={1} style={[styles.name, strong && styles.nameStrong]}>
          {children}
        </Text>
        {under ? (
          <Text numberOfLines={1} style={styles.quiet}>
            {under}
          </Text>
        ) : null}
      </View>
      {detail ? <Text style={styles.quiet}>{detail}</Text> : null}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  anchor: { height: 0, zIndex: 10 },
  label: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.xs,
    paddingBottom: 4,
    paddingHorizontal: 10,
    paddingTop: 8,
  },
  list: {
    backgroundColor: semantics.inputBackground,
    borderColor: semantics.border,
    borderRadius: 24,
    borderWidth: 1,
    elevation: 12,
    gap: 2,
    left: 0,
    padding: 6,
    position: "absolute",
    right: 0,
    shadowColor: primitives.forest[900],
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    top: 8,
  },
  name: {
    color: primitives.forest[700],
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
  },
  nameStrong: { color: semantics.foreground, fontFamily: mobileFonts.sansBold },
  option: {
    alignItems: "center",
    borderRadius: 18,
    flexDirection: "row",
    gap: 12,
    minHeight: 52,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  pressed: { backgroundColor: primitives.cream[100] },
  quiet: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.xs,
    fontVariant: ["tabular-nums"],
  },
  text: { flex: 1, minWidth: 0 },
})
