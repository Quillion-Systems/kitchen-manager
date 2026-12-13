import { fontSizes, mobileFonts, primitives, semantics } from "@kitchen-manager/design-tokens"
import { Check, ChevronDown } from "lucide-react-native"
import { useEffect, useRef, useState } from "react"
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"

export type SplitButtonProps = {
  formats?: ReadonlyArray<string>
  defaultFormat?: string
  actionPrefix?: string
  onExport?: (format: string) => void
  testID?: string
}

export function SplitButton({
  formats = ["CSV", "Markdown", "PDF"],
  defaultFormat = "CSV",
  actionPrefix = "Export",
  onExport,
  testID,
}: SplitButtonProps) {
  const [selectedFormat, setSelectedFormat] = useState(defaultFormat)
  const [menuOpen, setMenuOpen] = useState(false)
  const [state, setState] = useState<"idle" | "loading" | "done">("idle")
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const insets = useSafeAreaInsets()

  // Don't let the loading → done → idle timers fire into an unmounted button.
  useEffect(() => {
    const pending = timers.current
    return () => {
      for (const t of pending) clearTimeout(t)
    }
  }, [])

  function runExport() {
    if (state !== "idle") return
    setMenuOpen(false)
    setState("loading")
    onExport?.(selectedFormat)
    timers.current.push(setTimeout(() => setState("done"), 900))
    timers.current.push(setTimeout(() => setState("idle"), 2500))
  }

  const done = state === "done"

  return (
    <View testID={testID} style={styles.root}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ busy: state === "loading", disabled: state === "loading" }}
        onPress={runExport}
        disabled={state === "loading"}
        style={({ pressed }) => [
          styles.main,
          done ? styles.segmentDone : styles.segmentPrimary,
          pressed && !done && styles.segmentPressed,
        ]}
      >
        {state === "loading" ? (
          <>
            <ActivityIndicator size="small" color={semantics.accent} />
            <Text style={[styles.label, styles.labelPrimary]}>Preparing…</Text>
          </>
        ) : done ? (
          <>
            <Check size={16} color={semantics.accentForeground} strokeWidth={2.75} />
            <Text style={[styles.label, styles.labelDone]}>Downloaded</Text>
          </>
        ) : (
          <Text style={[styles.label, styles.labelPrimary]}>
            {actionPrefix} {selectedFormat}
          </Text>
        )}
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Choose export format"
        accessibilityState={{ expanded: menuOpen }}
        onPress={() => setMenuOpen(true)}
        style={({ pressed }) => [
          styles.toggle,
          styles.segmentPrimary,
          pressed && styles.segmentPressed,
        ]}
      >
        <View style={menuOpen ? styles.chevronOpen : null}>
          <ChevronDown size={16} color={semantics.accent} strokeWidth={2} />
        </View>
      </Pressable>

      {/* Bottom sheet instead of web's anchored dropdown — same convention as
          Select / ActionMenu on mobile. */}
      <Modal
        visible={menuOpen}
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        animationType="fade"
        onRequestClose={() => setMenuOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setMenuOpen(false)}>
          <Pressable
            accessibilityRole="menu"
            style={[styles.sheet, { paddingBottom: 24 + insets.bottom }]}
            onPress={(e) => e.stopPropagation()}
          >
            <ScrollView contentContainerStyle={styles.sheetInner}>
              {formats.map((format) => {
                const active = format === selectedFormat
                return (
                  <Pressable
                    key={format}
                    accessibilityRole="menuitem"
                    accessibilityState={{ checked: active }}
                    onPress={() => {
                      setSelectedFormat(format)
                      setMenuOpen(false)
                    }}
                    style={({ pressed }) => [styles.option, pressed && styles.optionPressed]}
                  >
                    <Text style={[styles.optionLabel, active && styles.optionLabelActive]}>
                      {format}
                    </Text>
                    {active ? (
                      <Check size={16} color={semantics.success} strokeWidth={2.75} />
                    ) : null}
                  </Pressable>
                )
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  backdrop: {
    backgroundColor: "rgba(19,36,26,0.45)",
    flex: 1,
    justifyContent: "flex-end",
  },
  chevronOpen: { transform: [{ rotate: "180deg" }] },
  label: { fontFamily: mobileFonts.sansBold, fontSize: fontSizes.sm },
  labelDone: { color: semantics.accentForeground },
  labelPrimary: { color: semantics.accent },
  main: {
    alignItems: "center",
    borderBottomLeftRadius: 999,
    borderTopLeftRadius: 999,
    flexDirection: "row",
    gap: 8,
    height: 48,
    paddingLeft: 20,
    paddingRight: 16,
  },
  option: {
    alignItems: "center",
    borderRadius: 14,
    flexDirection: "row",
    height: 44,
    justifyContent: "space-between",
    paddingHorizontal: 12,
  },
  optionLabel: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
  },
  optionLabelActive: { fontFamily: mobileFonts.sansBold },
  optionPressed: { backgroundColor: semantics.background },
  root: { alignItems: "center", alignSelf: "flex-start", flexDirection: "row", gap: 2 },
  segmentDone: { backgroundColor: semantics.accent },
  segmentPressed: { backgroundColor: primitives.forest[900] },
  segmentPrimary: { backgroundColor: semantics.primary },
  sheet: {
    backgroundColor: semantics.inputBackground,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: "70%",
    paddingHorizontal: 12,
    paddingTop: 12,
  },
  sheetInner: { gap: 2 },
  toggle: {
    alignItems: "center",
    borderBottomRightRadius: 999,
    borderTopRightRadius: 999,
    height: 48,
    justifyContent: "center",
    width: 44,
  },
})
