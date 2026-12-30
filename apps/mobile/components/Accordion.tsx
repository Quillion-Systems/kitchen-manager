import { fontSizes, mobileFonts, primitives, semantics } from "@kitchen-manager/design-tokens"
import { ChevronDown } from "lucide-react-native"
import { type ReactNode, useState } from "react"
import { Animated, Pressable, StyleSheet, Text, View } from "react-native"
import { easeLayout, useToggle } from "./motion"

export type AccordionItem = {
  id: string
  number?: string
  title: string
  meta?: string
  // Strings are wrapped in the muted body text style; anything else renders
  // as-is (RN can't style bare text through a parent View like CSS can).
  content: ReactNode
}

export type AccordionProps = {
  items: ReadonlyArray<AccordionItem>
  defaultOpenId?: string | null
  // Pass both to control which one is open.
  openId?: string | null
  onOpenChange?: (id: string | null) => void
  // False for sections that aren't steps.
  numbered?: boolean
  testID?: string
}

export function Accordion({
  items,
  defaultOpenId,
  openId: controlled,
  onOpenChange,
  numbered = true,
  testID,
}: AccordionProps) {
  const [own, setOwn] = useState<string | null>(
    defaultOpenId !== undefined ? defaultOpenId : (items[0]?.id ?? null),
  )

  const openId = controlled === undefined ? own : controlled
  const setOpenId = (id: string | null) => {
    easeLayout()
    setOwn(id)
    onOpenChange?.(id)
  }

  return (
    <View testID={testID} style={styles.list}>
      {items.map((item, idx) => {
        const open = item.id === openId
        const num = item.number ?? String(idx + 1).padStart(2, "0")
        return (
          <View key={item.id} style={[styles.item, open ? styles.itemOpen : styles.itemClosed]}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: open }}
              onPress={() => setOpenId(open ? null : item.id)}
              style={styles.header}
            >
              {numbered ? (
                <View style={[styles.number, open ? styles.numberOpen : styles.numberClosed]}>
                  <Text
                    style={[
                      styles.numberText,
                      open ? styles.numberTextOpen : styles.numberTextClosed,
                    ]}
                  >
                    {num}
                  </Text>
                </View>
              ) : null}
              <Text numberOfLines={1} style={styles.title}>
                {item.title}
              </Text>
              {item.meta ? <Text style={styles.meta}>{item.meta}</Text> : null}
              <Chevron open={open} />
            </Pressable>
            {open ? (
              <View style={styles.body}>
                {typeof item.content === "string" ? (
                  <Text style={styles.bodyText}>{item.content}</Text>
                ) : (
                  item.content
                )}
              </View>
            ) : null}
          </View>
        )
      })}
    </View>
  )
}

function Chevron({ open }: { open: boolean }) {
  const rotate = useToggle(open).interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "180deg"],
  })
  return (
    <Animated.View style={{ transform: [{ rotate }] }}>
      <ChevronDown size={16} color={semantics.primary} strokeWidth={2} />
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  body: { paddingBottom: 16, paddingHorizontal: 16 },
  bodyText: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
    lineHeight: fontSizes.sm * 1.45,
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    minHeight: 56,
    paddingHorizontal: 16,
  },
  item: {
    borderRadius: 18,
    borderWidth: 1.5,
    overflow: "hidden",
  },
  itemClosed: { backgroundColor: "transparent", borderColor: semantics.border },
  itemOpen: { backgroundColor: semantics.inputBackground, borderColor: semantics.primary },
  list: { gap: 8, width: "100%" },
  meta: {
    color: primitives.forest[700],
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.xs,
    fontVariant: ["tabular-nums"],
  },
  number: {
    alignItems: "center",
    borderRadius: 999,
    height: 28,
    justifyContent: "center",
    width: 28,
  },
  numberClosed: { backgroundColor: semantics.muted },
  numberOpen: { backgroundColor: semantics.primary },
  numberText: {
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.xs,
    fontVariant: ["tabular-nums"],
  },
  numberTextClosed: { color: semantics.primary },
  numberTextOpen: { color: semantics.accent },
  title: {
    color: semantics.foreground,
    flex: 1,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.base,
    minWidth: 0,
  },
})
