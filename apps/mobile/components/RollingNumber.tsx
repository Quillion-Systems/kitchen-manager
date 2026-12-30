import { useEffect, useRef } from "react"
import { Animated, StyleSheet, Text, type TextStyle, View } from "react-native"
import { SPRING, useReducedMotion } from "./motion"

// RN mirror of apps/web/src/components/rolling-number.tsx — text with a number
// in it ("350 g", "1.2 kg"). When it changes, each digit that's different rolls
// to its new value and the others stay put. Digits are matched by place, so 300
// to 350 only rolls the tens. Only for a quantity being edited in a sheet (see
// QuantityField). Everywhere else numbers just change.

type Part = { key: string; text: string; digit?: number }

function split(text: string): Part[] {
  const parts: Part[] = []
  text.split(/(\d+)/).forEach((chunk, i, all) => {
    if (!chunk) return
    if (i % 2 === 0) {
      parts.push({ key: `t${i}-${chunk}`, text: chunk })
      return
    }
    // Decimals count from the point, whole numbers from their last digit.
    const decimal = i > 1 && all[i - 1] === "."
    ;[...chunk].forEach((c, j) => {
      parts.push({ key: `d${i}-${decimal ? j : j - chunk.length}`, text: c, digit: Number(c) })
    })
  })
  return parts
}

export type RollingNumberProps = {
  children: string
  // Needs a lineHeight, which is how far a digit rolls.
  style: TextStyle & { lineHeight: number }
}

export function RollingNumber({ children, style }: RollingNumberProps) {
  const calm = useReducedMotion()
  if (calm) {
    return (
      <Text numberOfLines={1} style={style}>
        {children}
      </Text>
    )
  }
  return (
    <View accessible accessibilityLabel={children} style={styles.line}>
      {split(children).map((part) =>
        part.digit === undefined ? (
          <Text key={part.key} numberOfLines={1} style={style}>
            {/* A space on its own edge would take no room. */}
            {part.text.replaceAll(" ", "\u00a0")}
          </Text>
        ) : (
          <Digit key={part.key} value={part.digit} style={style} />
        ),
      )}
    </View>
  )
}

const ALL = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"]

function Digit({ value, style }: { value: number; style: RollingNumberProps["style"] }) {
  const at = useRef(new Animated.Value(value)).current
  useEffect(() => {
    Animated.spring(at, { toValue: value, ...SPRING, useNativeDriver: true }).start()
  }, [at, value])
  const y = Animated.multiply(at, -style.lineHeight)
  return (
    <View style={[styles.digit, { height: style.lineHeight }]}>
      {/* Gives the reel its width. */}
      <Text style={[style, styles.hidden]}>{value}</Text>
      <Animated.View style={[styles.reel, { transform: [{ translateY: y }] }]}>
        {ALL.map((n) => (
          <Text key={n} style={[style, styles.centred]}>
            {n}
          </Text>
        ))}
      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  centred: { textAlign: "center" },
  digit: { overflow: "hidden" },
  hidden: { opacity: 0 },
  line: { alignItems: "center", flexDirection: "row" },
  reel: { left: 0, position: "absolute", right: 0, top: 0 },
})
