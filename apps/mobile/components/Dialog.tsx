import { fontSizes, mobileFonts, primitives, semantics } from "@kitchen-manager/design-tokens"
import { X } from "lucide-react-native"
import type { ReactNode } from "react"
import { Animated, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native"
import { Button } from "./Button"
import { IconButton, iconButtonIconColor } from "./IconButton"
import { ModalLayer } from "./ModalLayer"
import { isCalm, Presence } from "./motion"

export type DialogRadioOption = {
  value: string
  label: string
}

export type DialogProps = {
  open?: boolean
  title: string
  description?: ReactNode
  children?: ReactNode
  // Optional touch-friendly radio rows for action modals (e.g. "Mark used up").
  radioOptions?: ReadonlyArray<DialogRadioOption>
  selectedRadio?: string
  onRadioChange?: (value: string) => void
  // null leaves the Cancel button out, for a notice with one way out.
  cancelLabel?: string | null
  onCancel?: () => void
  confirmLabel?: string
  onConfirm?: () => void
  confirmTone?: "primary" | "destructive"
  // "inline" renders the dialog card directly in layout; "modal" renders it in
  // an RN Modal over a dimmed backdrop, which closes it when pressed.
  mode?: "inline" | "modal"
  // "pill" uses standard rounded-full footer buttons; "touch" uses 56px tiles.
  footerLayout?: "pill" | "touch"
  onClose?: () => void
  testID?: string
}

export function Dialog({
  open = true,
  title,
  description,
  children,
  radioOptions,
  selectedRadio,
  onRadioChange,
  cancelLabel = "Cancel",
  onCancel,
  confirmLabel = "Confirm",
  onConfirm,
  confirmTone = "destructive",
  mode = "inline",
  footerLayout = "pill",
  onClose,
  testID,
}: DialogProps) {
  // Stand-ins for web's min-[400px] / min-[380px] breakpoints: narrow phones
  // stack the footer buttons full-width instead of side by side.
  const { width } = useWindowDimensions()
  const pillRow = width >= 400
  const touchRow = width >= 380

  if (mode === "inline" && !open) return null

  const isDestructive = confirmTone === "destructive"
  const handleCancel = onCancel ?? onClose

  const card = (
    <View
      testID={testID}
      accessibilityViewIsModal={mode === "modal"}
      accessibilityLabel={title}
      style={styles.card}
    >
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
        {onClose ? (
          <IconButton variant="soft" size="sm" accessibilityLabel="Close dialog" onPress={onClose}>
            <X size={16} color={iconButtonIconColor.soft} strokeWidth={2} />
          </IconButton>
        ) : null}
      </View>

      {description ? (
        typeof description === "string" ? (
          <Text style={styles.description}>{description}</Text>
        ) : (
          description
        )
      ) : null}

      {radioOptions && radioOptions.length > 0 ? (
        <View accessibilityRole="radiogroup" accessibilityLabel={title} style={styles.radioGroup}>
          {radioOptions.map((opt) => {
            const active = opt.value === selectedRadio
            return (
              <Pressable
                key={opt.value}
                accessibilityRole="radio"
                accessibilityState={{ checked: active }}
                onPress={() => onRadioChange?.(opt.value)}
                style={({ pressed }) => [
                  styles.radioRow,
                  active ? styles.radioRowActive : pressed && styles.radioRowPressed,
                ]}
              >
                <View style={[styles.radioOuter, active && styles.radioOuterActive]}>
                  {active ? <View style={styles.radioInner} /> : null}
                </View>
                <Text style={styles.radioLabel}>{opt.label}</Text>
              </Pressable>
            )
          })}
        </View>
      ) : null}

      {children}

      {footerLayout === "touch" ? (
        <View style={[styles.touchFooter, touchRow && styles.footerRow]}>
          {cancelLabel === null ? null : (
            <Pressable
              accessibilityRole="button"
              onPress={handleCancel}
              style={({ pressed }) => [
                styles.touchButton,
                styles.touchCancel,
                touchRow && styles.flex1,
                pressed && styles.touchCancelPressed,
              ]}
            >
              <Text style={styles.touchCancelText}>{cancelLabel}</Text>
            </Pressable>
          )}
          <Pressable
            accessibilityRole="button"
            onPress={onConfirm}
            style={({ pressed }) => [
              styles.touchButton,
              isDestructive ? styles.confirmDestructive : styles.confirmPrimary,
              touchRow && styles.flex1,
              pressed &&
                (isDestructive ? styles.confirmDestructivePressed : styles.confirmPrimaryPressed),
            ]}
          >
            <Text
              style={[
                styles.confirmText,
                isDestructive ? styles.confirmTextDestructive : styles.confirmTextPrimary,
              ]}
            >
              {confirmLabel}
            </Text>
          </Pressable>
        </View>
      ) : (
        // column-reverse puts Confirm on top when stacked, matching web.
        <View style={[styles.pillFooter, pillRow && styles.pillFooterRow]}>
          {cancelLabel === null ? null : (
            <Button variant="white" size="md" onPress={handleCancel}>
              <Text style={styles.pillCancelText}>{cancelLabel}</Text>
            </Button>
          )}
          <Pressable
            accessibilityRole="button"
            onPress={onConfirm}
            style={({ pressed }) => [
              styles.pillConfirm,
              isDestructive ? styles.confirmDestructive : styles.confirmPrimary,
              pressed &&
                (isDestructive ? styles.confirmDestructivePressed : styles.confirmPrimaryPressed),
            ]}
          >
            <Text
              style={[
                styles.confirmText,
                styles.pillConfirmText,
                isDestructive ? styles.confirmTextDestructive : styles.confirmTextPrimary,
              ]}
            >
              {confirmLabel}
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  )

  if (mode === "modal") {
    return (
      // Android back maps to onClose, like Escape on web. The backdrop itself
      // doesn't dismiss — web doesn't either, since these confirm actions.
      <Presence>
        {open ? (
          <ModalLayer key="dialog" onClose={onClose} style={styles.backdrop}>
            {(at) => (
              <Animated.View
                style={[
                  styles.modalFrame,
                  {
                    opacity: at,
                    transform: [
                      {
                        translateY: at.interpolate({
                          inputRange: [0, 1],
                          outputRange: [isCalm() ? 0 : 12, 0],
                        }),
                      },
                    ],
                  },
                ]}
              >
                {card}
              </Animated.View>
            )}
          </ModalLayer>
        ) : null}
      </Presence>
    )
  }

  return card
}

const styles = StyleSheet.create({
  backdrop: {
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
  },
  card: {
    backgroundColor: semantics.surface,
    borderRadius: 24,
    elevation: 8,
    gap: 14,
    padding: 20,
    shadowColor: primitives.forest[900],
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    width: "100%",
  },
  confirmDestructive: { backgroundColor: semantics.destructive },
  confirmDestructivePressed: { backgroundColor: primitives.rust[700] },
  confirmPrimary: { backgroundColor: semantics.primary },
  confirmPrimaryPressed: { backgroundColor: primitives.forest[900] },
  confirmText: { fontFamily: mobileFonts.sansBold, fontSize: fontSizes.base },
  confirmTextDestructive: { color: semantics.destructiveForeground },
  confirmTextPrimary: { color: semantics.accent },
  description: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
    lineHeight: fontSizes.sm * 1.45,
  },
  flex1: { flex: 1 },
  footerRow: { flexDirection: "row" },
  header: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
  },
  modalFrame: { maxWidth: 448, width: "100%" },
  pillCancelText: {
    color: semantics.primary,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.sm,
  },
  pillConfirm: {
    alignItems: "center",
    borderRadius: 999,
    height: 48,
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  pillConfirmText: { fontSize: fontSizes.sm },
  pillFooter: { flexDirection: "column-reverse", gap: 8, marginTop: 4 },
  pillFooterRow: { flexDirection: "row", justifyContent: "flex-end" },
  radioGroup: { gap: 8 },
  radioInner: {
    backgroundColor: semantics.primary,
    borderRadius: 999,
    height: 10,
    width: 10,
  },
  radioLabel: {
    color: semantics.foreground,
    flexShrink: 1,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.base,
  },
  radioOuter: {
    alignItems: "center",
    borderColor: semantics.input,
    borderRadius: 999,
    borderWidth: 2,
    height: 20,
    justifyContent: "center",
    width: 20,
  },
  radioOuterActive: { borderColor: semantics.primary },
  radioRow: {
    alignItems: "center",
    backgroundColor: "transparent",
    borderColor: semantics.border,
    borderRadius: 16,
    borderWidth: 1.5,
    flexDirection: "row",
    gap: 12,
    minHeight: 56,
    paddingHorizontal: 16,
  },
  radioRowActive: {
    backgroundColor: semantics.inputBackground,
    borderColor: semantics.primary,
  },
  radioRowPressed: { backgroundColor: semantics.background },
  title: {
    color: semantics.foreground,
    flex: 1,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes.lg,
    letterSpacing: fontSizes.lg * -0.02,
    lineHeight: fontSizes.lg * 1.25,
  },
  touchButton: {
    alignItems: "center",
    borderRadius: 18,
    height: 56,
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  touchCancel: {
    backgroundColor: "transparent",
    borderColor: semantics.input,
    borderWidth: 1.5,
  },
  touchCancelPressed: { backgroundColor: semantics.background },
  touchCancelText: {
    color: semantics.primary,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.base,
  },
  touchFooter: { gap: 8, marginTop: 4 },
})
