import { fontSizes, mobileFonts, semantics } from "@kitchen-manager/design-tokens"
import { type LucideIcon, Minus, Plus } from "lucide-react-native"
import { useEffect, useRef, useState } from "react"
import { StyleSheet, Text, TextInput, View } from "react-native"
import { IconButton, iconButtonIconColor } from "./IconButton"
import { RollingNumber } from "./RollingNumber"

// RN mirror of apps/web/src/components/quantity-field.tsx — how much of
// something. Press the number to type it, or nudge it with the buttons; holding
// one keeps going. This is the one place numbers roll as they change, and it's
// for editing in a sheet. Numbers elsewhere just change.
export type QuantityFieldProps = {
  value: number
  onChange: (value: number) => void
  label: string
  // The value as shown at rest: "1½ bags", "1.2 kg".
  format: (value: number) => string
  // The unit beside the number while typing: "bags", "g".
  unit: (value: number) => string
  // The buttons land on multiples of this.
  step?: number
  // Smaller steps for 1 and under, so half a jar is one press away.
  fine?: number
  // Zero is only allowed when this is 0.
  min?: number
  max?: number
}

const PARTS: Record<string, number> = { "¼": 0.25, "½": 0.5, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3 }
const tidy = (n: number) => Math.round(n * 100) / 100

// Reads "12", "1.5", "1,5", "1/2", "1 1/2" and "1½". Null when it isn't a number.
export function readQuantity(text: string): number | null {
  const m = text
    .trim()
    .replace(",", ".")
    .match(/^(\d*\.?\d*)\s*(?:([¼½¾⅓⅔])|(\d+)\/(\d+))?$/)
  const over = text.trim().match(/^(\d+)\/(\d+)$/)
  if (over) return Number(over[2]) ? tidy(Number(over[1]) / Number(over[2])) : null
  if (!m || !/[\d¼½¾⅓⅔]/.test(text)) return null
  const part = m[2] ? (PARTS[m[2]] ?? 0) : m[3] ? Number(m[3]) / Number(m[4]) : 0
  const n = Number(m[1] || 0) + part
  return Number.isFinite(n) ? tidy(n) : null
}

export function QuantityField({
  value,
  onChange,
  label,
  format,
  unit,
  step = 1,
  fine = step,
  min = 0.01,
  max = 99999,
}: QuantityFieldProps) {
  // What's being typed; null at rest.
  const [draft, setDraft] = useState<string | null>(null)
  const [over, setOver] = useState(false)
  const typing = draft !== null

  const up = (n: number) =>
    Math.min(max, tidy(n < 1 ? n + fine : (Math.floor(n / step + 1e-6) + 1) * step))
  const down = (n: number) =>
    tidy(n <= 1 ? n - fine : Math.max(fine < step ? 1 : 0, (Math.ceil(n / step - 1e-6) - 1) * step))

  function type(text: string) {
    const clean = text.replace(/[^\d.,/ ¼½¾⅓⅔]/g, "").slice(0, 8)
    setDraft(clean)
    const n = readQuantity(clean)
    setOver(n !== null && n > max)
    if (n !== null && n >= min) onChange(Math.min(n, max))
  }
  const nudge = (next: (n: number) => number) => (n: number) => {
    setOver(false)
    setDraft((now) => (now === null ? null : String(next(n))))
    onChange(next(n))
  }

  return (
    <View style={styles.root}>
      <View style={styles.line}>
        <Nudge
          icon={Minus}
          label="Less"
          value={value}
          disabled={down(value) < min}
          onNudge={nudge(down)}
        />
        <View style={[styles.box, typing && styles.boxTyping]}>
          <TextInput
            accessibilityLabel={`${label}, in ${unit(2)}`}
            keyboardType="decimal-pad"
            returnKeyType="done"
            selectTextOnFocus
            selectionColor={semantics.accent}
            value={draft ?? String(value)}
            onFocus={() => setDraft(String(value))}
            onChangeText={type}
            onBlur={() => setDraft(null)}
            style={[styles.input, !typing && styles.unseen]}
          />
          {typing ? (
            <Text numberOfLines={1} style={styles.unit}>
              {unit(value)}
            </Text>
          ) : (
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              pointerEvents="none"
              style={styles.rest}
            >
              <RollingNumber style={ROLL}>{format(value)}</RollingNumber>
            </View>
          )}
        </View>
        <Nudge icon={Plus} label="More" value={value} disabled={value >= max} onNudge={nudge(up)} />
      </View>
      {over && value === max ? (
        <Text accessibilityLiveRegion="polite" style={styles.over}>
          {`You only have ${format(max)}.`}
        </Text>
      ) : null}
    </View>
  )
}

// One press, one step. Held down, it repeats and speeds up.
function Nudge({
  icon: Icon,
  label,
  value,
  disabled,
  onNudge,
}: {
  icon: LucideIcon
  label: string
  value: number
  disabled: boolean
  onNudge: (n: number) => void
}) {
  const live = useRef({ value, disabled, onNudge })
  live.current = { value, disabled, onNudge }
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const held = useRef(false)
  const stop = () => clearTimeout(timer.current)
  useEffect(() => () => clearTimeout(timer.current), [])
  function repeat(wait: number) {
    timer.current = setTimeout(() => {
      if (live.current.disabled) return
      held.current = true
      live.current.onNudge(live.current.value)
      repeat(Math.max(35, wait > 200 ? 140 : wait * 0.9))
    }, wait)
  }
  return (
    <IconButton
      variant="white"
      accessibilityLabel={label}
      disabled={disabled}
      onPressIn={() => {
        held.current = false
        repeat(400)
      }}
      onPressOut={stop}
      // Without this, a long press still counts as a press when let go.
      onLongPress={() => {}}
      onPress={() => {
        if (!held.current) onNudge(value)
      }}
    >
      <Icon size={20} color={iconButtonIconColor.white} strokeWidth={2.5} />
    </IconButton>
  )
}

const ROLL = {
  color: semantics.foreground,
  fontFamily: mobileFonts.sansExtrabold,
  fontSize: fontSizes.xl,
  fontVariant: ["tabular-nums"],
  lineHeight: 28,
} satisfies React.ComponentProps<typeof RollingNumber>["style"]

const styles = StyleSheet.create({
  box: {
    alignItems: "center",
    backgroundColor: semantics.inputBackground,
    borderColor: semantics.input,
    borderRadius: 16,
    borderWidth: 1.5,
    flex: 1,
    flexDirection: "row",
    height: 52,
    justifyContent: "center",
    overflow: "hidden",
  },
  boxTyping: { borderColor: semantics.primary },
  input: {
    ...ROLL,
    alignSelf: "stretch",
    flex: 1,
    lineHeight: undefined,
    paddingRight: 6,
    paddingVertical: 0,
    textAlign: "right",
  },
  line: { alignItems: "center", flexDirection: "row", gap: 8 },
  over: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.sm,
    textAlign: "center",
  },
  rest: {
    alignItems: "center",
    bottom: 0,
    justifyContent: "center",
    left: 0,
    position: "absolute",
    right: 0,
    top: 0,
  },
  root: { gap: 8 },
  unit: {
    color: semantics.mutedForeground,
    flex: 1,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.base,
  },
  unseen: { opacity: 0 },
})
