import { fontSizes, mobileFonts, primitives, semantics } from "@kitchen-manager/design-tokens"
import { ArrowLeft, type LucideIcon, X } from "lucide-react-native"
import { type ReactNode, useEffect, useRef, useState } from "react"
import {
  Animated,
  BackHandler,
  Keyboard,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { IconButton, iconButtonIconColor } from "./IconButton"
import { usePhone } from "./layout"
import { ModalLayer } from "./ModalLayer"
import { FadeIn, isCalm, Presence, SPRING, usePresence } from "./motion"
import { PaneContext, type PaneStep } from "./Pane"

// RN mirror of apps/web/src/components/sheet.tsx — a form, picker or list of
// actions over the screen: a sheet from the bottom edge on phones, a centred
// card on tablets. It closes by dragging its top down, pressing outside it, the
// back button or its X. Use Dialog for a yes/no question.
export type SheetProps = {
  open: boolean
  title: string
  // A quieter line under the title.
  description?: ReactNode
  // Sits left of the title, e.g. a picture.
  media?: ReactNode
  // Stays in reach below what scrolls, e.g. the button that saves.
  footer?: ReactNode
  onClose: () => void
  // Once it has left the screen. Open another modal from here, not from onClose:
  // iOS can only show one at a time.
  onGone?: () => void
  children: ReactNode
  testID?: string
}

export function Sheet({ open, ...rest }: SheetProps) {
  return <Presence>{open ? <Panel key="sheet" {...rest} /> : null}</Presence>
}

// Far or fast enough down to mean "close".
const FAR = 110
const FAST = 0.5

function Panel({
  title,
  description,
  media,
  footer,
  onClose,
  onGone,
  children,
  testID,
}: Omit<SheetProps, "open">) {
  const insets = useSafeAreaInsets()
  const { height } = useWindowDimensions()
  const phone = usePhone()
  const { present } = usePresence()
  const [step, setStep] = useState<PaneStep | null>(null)
  const close = useRef(onClose)
  close.current = onClose
  const goneRef = useRef(onGone)
  goneRef.current = onGone
  useEffect(() => () => goneRef.current?.(), [])

  const drag = useRef(new Animated.Value(0)).current
  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => g.dy > 6 && g.dy > Math.abs(g.dx),
      onPanResponderMove: (_, g) => drag.setValue(Math.max(0, g.dy)),
      onPanResponderRelease: (_, g) => {
        if (g.dy > FAR || g.vy > FAST) close.current()
        else Animated.spring(drag, { toValue: 0, ...SPRING, useNativeDriver: true }).start()
      },
      onPanResponderTerminate: () =>
        Animated.spring(drag, { toValue: 0, ...SPRING, useNativeDriver: true }).start(),
    }),
  ).current

  // The back button goes back a step before it closes.
  const back = () => (step ? step.back() : onClose())
  const bottom = phone ? 24 + insets.bottom : 24

  return (
    <ModalLayer onClose={back} style={phone ? styles.root : styles.rootWide}>
      {(at) => {
        const slide = at.interpolate({
          inputRange: [0, 1],
          outputRange: [isCalm() ? 0 : phone ? height : 12, 0],
        })
        return (
          <Animated.View
            testID={testID}
            accessibilityViewIsModal
            accessibilityLabel={step?.title ?? title}
            style={[
              styles.sheet,
              { maxHeight: height * 0.92 - insets.top },
              phone ? null : styles.sheetWide,
              // A drag that closed it carries on from where the finger left.
              { transform: [{ translateY: phone ? Animated.add(slide, drag) : slide }] },
              phone && !isCalm() ? null : { opacity: at },
            ]}
          >
            <View {...(phone && present ? pan.panHandlers : null)} style={styles.top}>
              {phone ? <View style={styles.handle} /> : null}
              <View style={styles.header}>
                {step ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Back"
                    onPress={step.back}
                    style={({ pressed }) => [styles.back, pressed && styles.backPressed]}
                  >
                    <ArrowLeft size={22} color={semantics.foreground} />
                  </Pressable>
                ) : (
                  media
                )}
                <View style={styles.headerText}>
                  <Text accessibilityRole="header" style={styles.title}>
                    {step?.title ?? title}
                  </Text>
                  {description && !step ? (
                    <Text style={styles.description}>{description}</Text>
                  ) : null}
                </View>
                {/* A step only goes back, so nothing filled in is lost to a stray press. */}
                {step ? null : (
                  <IconButton variant="soft" size="sm" accessibilityLabel="Close" onPress={onClose}>
                    <X size={16} color={iconButtonIconColor.soft} strokeWidth={2} />
                  </IconButton>
                )}
              </View>
            </View>
            <PaneContext value={setStep}>
              <View style={step ? styles.hidden : styles.main}>
                <ScrollView
                  keyboardShouldPersistTaps="handled"
                  bounces={false}
                  contentContainerStyle={[styles.content, { paddingBottom: footer ? 16 : bottom }]}
                >
                  {children}
                </ScrollView>
                {footer ? (
                  <View style={[styles.footer, { paddingBottom: bottom }]}>{footer}</View>
                ) : null}
              </View>
            </PaneContext>
            {step ? (
              <FadeIn key={step.title} from={{ x: 24 }} style={styles.main}>
                <ScrollView
                  keyboardShouldPersistTaps="handled"
                  bounces={false}
                  contentContainerStyle={[
                    styles.content,
                    styles.stepContent,
                    { paddingBottom: bottom },
                  ]}
                >
                  {step.content}
                </ScrollView>
              </FadeIn>
            ) : null}
          </Animated.View>
        )
      }}
    </ModalLayer>
  )
}

export type SheetAction = {
  label: string
  icon?: LucideIcon
  tone?: "default" | "destructive"
  disabled?: boolean
  onSelect: () => void
}

// The rows of an actions sheet, big enough for a thumb.
export function SheetActions({ actions }: { actions: ReadonlyArray<SheetAction> }) {
  return (
    <View style={styles.actions}>
      {actions.map(({ label, icon: Icon, tone, disabled, onSelect }) => {
        const danger = tone === "destructive"
        return (
          <Pressable
            key={label}
            accessibilityRole="button"
            accessibilityState={{ disabled: !!disabled }}
            disabled={disabled}
            onPress={onSelect}
            style={({ pressed }) => [
              styles.action,
              pressed && styles.actionPressed,
              disabled && styles.actionDisabled,
            ]}
          >
            {Icon ? (
              <Icon size={20} color={danger ? semantics.destructive : primitives.forest[700]} />
            ) : null}
            <Text style={[styles.actionLabel, danger && styles.actionDanger]}>{label}</Text>
          </Pressable>
        )
      })}
    </View>
  )
}

// A sheet of actions about one thing. An action that opens another sheet has to
// wait for this one to leave, so they all run once it has.
export function ActionSheet({
  open,
  title,
  description,
  media,
  actions,
  onClose,
}: Pick<SheetProps, "open" | "title" | "description" | "media" | "onClose"> & {
  actions: ReadonlyArray<SheetAction>
}) {
  const next = useRef<(() => void) | null>(null)
  return (
    <Sheet
      open={open}
      title={title}
      description={description}
      media={media}
      onClose={onClose}
      onGone={() => {
        const run = next.current
        next.current = null
        run?.()
      }}
    >
      <SheetActions
        actions={actions.map((action) => ({
          ...action,
          onSelect: () => {
            next.current = action.onSelect
            onClose()
          },
        }))}
      />
    </Sheet>
  )
}

// Runs `onBack` for Android's back button while `on`. Returns true to keep the
// screen from going back too.
export function useBackButton(on: boolean, onBack: () => void) {
  const back = useRef(onBack)
  back.current = onBack
  useEffect(() => {
    if (!on) return
    const listener = BackHandler.addEventListener("hardwareBackPress", () => {
      if (Keyboard.isVisible()) Keyboard.dismiss()
      back.current()
      return true
    })
    return () => listener.remove()
  }, [on])
}

const styles = StyleSheet.create({
  action: {
    alignItems: "center",
    borderRadius: 16,
    flexDirection: "row",
    gap: 14,
    minHeight: 52,
    paddingHorizontal: 12,
  },
  actionDanger: { color: semantics.destructive },
  actionDisabled: { opacity: 0.5 },
  actionLabel: {
    color: semantics.foreground,
    flexShrink: 1,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.base,
  },
  actionPressed: { backgroundColor: semantics.muted },
  actions: { marginHorizontal: -8 },
  back: {
    alignItems: "center",
    borderRadius: 999,
    height: 44,
    justifyContent: "center",
    marginLeft: -10,
    marginRight: -8,
    width: 44,
  },
  backPressed: { backgroundColor: semantics.muted },
  content: { paddingHorizontal: 20 },
  description: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
  },
  footer: { paddingHorizontal: 20 },
  handle: {
    alignSelf: "center",
    backgroundColor: semantics.input,
    borderRadius: 999,
    height: 6,
    width: 40,
  },
  header: { alignItems: "center", flexDirection: "row", gap: 12, minHeight: 44 },
  headerText: { flex: 1 },
  hidden: { display: "none" },
  main: { flexShrink: 1 },
  root: { justifyContent: "flex-end" },
  rootWide: { alignItems: "center", justifyContent: "center", padding: 24 },
  sheet: {
    backgroundColor: semantics.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    flexShrink: 1,
    overflow: "hidden",
    paddingTop: 12,
    width: "100%",
  },
  sheetWide: { borderRadius: 24, maxWidth: 448, paddingTop: 20 },
  stepContent: { gap: 16 },
  title: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes.xl,
    letterSpacing: fontSizes.xl * -0.02,
  },
  top: { gap: 12, paddingBottom: 16, paddingHorizontal: 20 },
})
