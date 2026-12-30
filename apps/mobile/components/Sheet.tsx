import { fontSizes, mobileFonts, semantics } from "@kitchen-manager/design-tokens"
import { X } from "lucide-react-native"
import type { ReactNode } from "react"
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { IconButton, iconButtonIconColor } from "./IconButton"

// RN mirror of apps/web/src/components/sheet.tsx — a form or picker over the
// screen: a sheet from the bottom edge on phones, a centred card on tablets. Use
// Dialog for a yes/no question; this one leaves the buttons to its children.
export type SheetProps = {
  open: boolean
  title: string
  // A quieter line under the title.
  description?: string
  onClose: () => void
  children: ReactNode
  testID?: string
}

export function Sheet({ open, title, description, onClose, children, testID }: SheetProps) {
  const insets = useSafeAreaInsets()
  const wide = useWindowDimensions().width >= 768

  return (
    <Modal
      visible={open}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType={wide ? "fade" : "slide"}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior="padding"
        style={[styles.root, wide && styles.rootWide, { paddingTop: insets.top + 16 }]}
      >
        {/* Behind the sheet, so pressing the sheet never closes it. */}
        <Pressable
          accessible={false}
          importantForAccessibility="no"
          onPress={onClose}
          style={styles.backdrop}
        />
        <View
          testID={testID}
          accessibilityViewIsModal
          accessibilityLabel={title}
          style={[styles.sheet, wide && styles.sheetWide]}
        >
          {wide ? null : <View style={styles.handle} />}
          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text accessibilityRole="header" style={styles.title}>
                {title}
              </Text>
              {description ? <Text style={styles.description}>{description}</Text> : null}
            </View>
            <IconButton variant="soft" size="sm" accessibilityLabel="Close" onPress={onClose}>
              <X size={16} color={iconButtonIconColor.soft} strokeWidth={2} />
            </IconButton>
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: wide ? 24 : 24 + insets.bottom }}
          >
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: {
    backgroundColor: "rgba(19,36,26,0.5)",
    bottom: 0,
    left: 0,
    position: "absolute",
    right: 0,
    top: 0,
  },
  description: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
  },
  handle: {
    alignSelf: "center",
    backgroundColor: semantics.input,
    borderRadius: 999,
    height: 6,
    width: 40,
  },
  header: { alignItems: "center", flexDirection: "row", gap: 12 },
  headerText: { flex: 1 },
  root: { flex: 1, justifyContent: "flex-end" },
  rootWide: { alignItems: "center", justifyContent: "center" },
  sheet: {
    backgroundColor: semantics.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    flexShrink: 1,
    gap: 16,
    paddingHorizontal: 20,
    paddingTop: 12,
    width: "100%",
  },
  sheetWide: { borderRadius: 24, maxWidth: 448, paddingTop: 20 },
  title: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes.xl,
    letterSpacing: fontSizes.xl * -0.02,
  },
})
