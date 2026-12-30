import { fontSizes, mobileFonts, semantics } from "@kitchen-manager/design-tokens"
import { useState } from "react"
import { Pressable, StyleSheet, Text } from "react-native"
import { ActionSheet } from "./Sheet"

export type ActionMenuAction = {
  type?: "action"
  label: string
  onSelect: () => void
  destructive?: boolean
  disabled?: boolean
}

export type ActionMenuDivider = { type: "divider" }

export type ActionMenuItem = ActionMenuAction | ActionMenuDivider

// A "···" button that opens its actions in a bottom sheet.
export type ActionMenuProps = {
  // Accessible label for the trigger button (there's no visible text — the
  // trigger is a "···" glyph).
  label: string
  items: ActionMenuItem[]
  // "ghost" drops the trigger's outline, for a menu on every row of a list.
  variant?: "outline" | "ghost"
  testID?: string
}

export function ActionMenu({ label, items, variant = "outline", testID }: ActionMenuProps) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [
          styles.trigger,
          variant === "ghost" && styles.triggerGhost,
          pressed && (variant === "ghost" ? styles.triggerGhostPressed : styles.triggerPressed),
        ]}
      >
        <Text style={styles.triggerDots}>···</Text>
      </Pressable>

      <ActionSheet
        open={open}
        title={label.replace(/^Options for /, "")}
        onClose={() => setOpen(false)}
        actions={items.flatMap((item) =>
          item.type === "divider"
            ? []
            : [
                {
                  label: item.label,
                  disabled: item.disabled,
                  tone: item.destructive ? ("destructive" as const) : undefined,
                  onSelect: item.onSelect,
                },
              ],
        )}
      />
    </>
  )
}

const styles = StyleSheet.create({
  trigger: {
    alignItems: "center",
    backgroundColor: semantics.inputBackground,
    borderColor: semantics.input,
    borderRadius: 999,
    borderWidth: 1.5,
    height: 44,
    justifyContent: "center",
    width: 44,
  },
  triggerDots: {
    color: semantics.primary,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes.base,
    letterSpacing: 1,
  },
  triggerGhost: { backgroundColor: "transparent", borderColor: "transparent" },
  triggerGhostPressed: { backgroundColor: semantics.muted },
  triggerPressed: { borderColor: semantics.primary },
})
