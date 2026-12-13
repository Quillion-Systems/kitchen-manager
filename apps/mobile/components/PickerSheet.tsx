import { fontSizes, mobileFonts, primitives, semantics } from "@kitchen-manager/design-tokens"
import { Check } from "lucide-react-native"
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"

export type PickerSheetOption = {
  value: string
  label: string
  note?: string
  disabled?: boolean
}

export type PickerSheetProps = {
  title: string
  options: ReadonlyArray<PickerSheetOption>
  value: string
  onValueChange: (value: string) => void
  onClose?: () => void
  open?: boolean
  // "inline" renders the sheet in layout; "modal" renders it in an RN Modal
  // as a bottom sheet over a dimmed backdrop.
  mode?: "inline" | "modal"
  testID?: string
}

export function PickerSheet({
  title,
  options,
  value,
  onValueChange,
  onClose,
  open = true,
  mode = "inline",
  testID,
}: PickerSheetProps) {
  const insets = useSafeAreaInsets()

  if (mode === "inline" && !open) return null

  const sheet = (
    <View
      testID={testID}
      accessibilityViewIsModal={mode === "modal"}
      accessibilityLabel={title}
      style={styles.sheet}
    >
      <View style={styles.handle} />
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
        {onClose ? (
          <Pressable
            accessibilityRole="button"
            onPress={onClose}
            hitSlop={8}
            style={({ pressed }) => [styles.done, pressed && styles.donePressed]}
          >
            <Text style={styles.doneText}>Done</Text>
          </Pressable>
        ) : null}
      </View>
      <ScrollView contentContainerStyle={styles.options}>
        {options.map((option) => {
          const selected = option.value === value
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected, disabled: !!option.disabled }}
              disabled={option.disabled}
              onPress={() => {
                onValueChange(option.value)
                onClose?.()
              }}
              style={({ pressed }) => [
                styles.option,
                selected ? styles.optionSelected : pressed && styles.optionPressed,
                option.disabled && styles.optionDisabled,
              ]}
            >
              <Text
                numberOfLines={1}
                style={[styles.optionLabel, selected && styles.optionLabelSelected]}
              >
                {option.label}
              </Text>
              <View style={styles.optionTrailing}>
                {option.note ? (
                  <Text style={[styles.optionNote, selected && styles.optionNoteSelected]}>
                    {option.note}
                  </Text>
                ) : null}
                {selected ? <Check size={16} color={semantics.accent} strokeWidth={2.75} /> : null}
              </View>
            </Pressable>
          )
        })}
      </ScrollView>
    </View>
  )

  if (mode === "modal") {
    return (
      <Modal
        visible={open}
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        animationType="fade"
        onRequestClose={() => onClose?.()}
      >
        {/* Backdrop press closes; the sheet swallows presses so tapping inside
            it doesn't also dismiss. */}
        {/* The sheet floats near the bottom edge, so the backdrop pads it clear
            of the home indicator. */}
        <Pressable
          style={[styles.backdrop, { paddingBottom: 8 + insets.bottom }]}
          onPress={() => onClose?.()}
        >
          <Pressable style={styles.modalFrame} onPress={(e) => e.stopPropagation()}>
            {sheet}
          </Pressable>
        </Pressable>
      </Modal>
    )
  }

  return sheet
}

const styles = StyleSheet.create({
  backdrop: {
    backgroundColor: "rgba(19,36,26,0.5)",
    flex: 1,
    justifyContent: "flex-end",
    padding: 8,
  },
  done: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  donePressed: { backgroundColor: semantics.muted },
  doneText: {
    color: primitives.forest[700],
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.xs,
  },
  handle: {
    alignSelf: "center",
    backgroundColor: semantics.input,
    borderRadius: 999,
    height: 6,
    width: 40,
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingBottom: 6,
    paddingHorizontal: 4,
    paddingTop: 8,
  },
  modalFrame: { alignSelf: "center", maxHeight: "85%", maxWidth: 448, width: "100%" },
  option: {
    alignItems: "center",
    borderRadius: 16,
    flexDirection: "row",
    gap: 12,
    height: 56,
    justifyContent: "space-between",
    paddingHorizontal: 16,
  },
  optionDisabled: { opacity: 0.5 },
  optionLabel: {
    color: semantics.foreground,
    flexShrink: 1,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.base,
  },
  optionLabelSelected: { color: semantics.accent },
  optionNote: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.xs,
  },
  optionNoteSelected: { color: semantics.soft },
  optionPressed: { backgroundColor: semantics.background },
  optionSelected: { backgroundColor: semantics.primary },
  optionTrailing: { alignItems: "center", flexDirection: "row", flexShrink: 0, gap: 8 },
  options: { gap: 4 },
  sheet: {
    backgroundColor: semantics.surface,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    flexShrink: 1,
    gap: 6,
    paddingBottom: 16,
    paddingHorizontal: 16,
    paddingTop: 10,
    width: "100%",
  },
  title: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes.md,
    letterSpacing: fontSizes.md * -0.02,
  },
})
