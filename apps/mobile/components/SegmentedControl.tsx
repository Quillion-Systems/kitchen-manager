import { fontSizes, mobileFonts, primitives, semantics } from "@kitchen-manager/design-tokens"
import { Animated, Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native"
import { useSlider } from "./motion"

export type SegmentedControlOption<T extends string = string> = {
  value: T
  label: string
  disabled?: boolean
}

export type SegmentedControlProps<T extends string = string> = {
  value: T
  onValueChange: (value: T) => void
  options: SegmentedControlOption<T>[]
  variant?: "light" | "dark"
  testID?: string
}

export function SegmentedControl<T extends string = string>({
  value,
  onValueChange,
  options,
  variant = "light",
  testID,
}: SegmentedControlProps<T>) {
  const isDark = variant === "dark"
  const segmentHeight = isDark ? 40 : 44

  const { measure, slider } = useSlider(value)
  const indicatorColors: ViewStyle = isDark ? styles.indicatorDark : styles.indicatorLight

  return (
    <View testID={testID} style={[styles.wrapper, isDark ? styles.trackDark : styles.trackLight]}>
      {slider ? (
        <Animated.View
          pointerEvents="none"
          style={[styles.indicator, indicatorColors, { height: segmentHeight }, slider]}
        />
      ) : null}
      <View accessibilityRole="radiogroup" style={styles.track}>
        {options.map((option) => {
          const isSelected = option.value === value
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityState={{ selected: isSelected, disabled: !!option.disabled }}
              disabled={option.disabled}
              onPress={() => onValueChange(option.value)}
              onLayout={measure(option.value)}
              style={[styles.segment, { height: segmentHeight }]}
            >
              <Text
                style={[
                  isDark ? styles.labelDark : styles.labelLight,
                  isSelected
                    ? isDark
                      ? styles.labelSelectedDark
                      : styles.labelSelectedLight
                    : null,
                  option.disabled && styles.labelDisabled,
                ]}
              >
                {option.label}
              </Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  // Indicator sits inside the track's padding area (top: 4, matches the
  // track's p=4). The track still holds the labels on top.
  indicator: {
    borderRadius: 999,
    position: "absolute",
    top: 4,
    zIndex: 0,
  },
  indicatorDark: { backgroundColor: semantics.accent },
  indicatorLight: {
    backgroundColor: semantics.primary,
    elevation: 3,
    shadowColor: primitives.forest[900],
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
  },
  labelDark: {
    color: primitives.forest[200],
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.sm,
  },
  labelDisabled: { opacity: 0.5 },
  labelLight: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: 15,
  },
  labelSelectedDark: { color: semantics.accentForeground },
  labelSelectedLight: { color: semantics.accent },
  segment: {
    alignItems: "center",
    borderRadius: 999,
    flex: 1,
    justifyContent: "center",
    // Labels need to render above the sliding indicator.
    zIndex: 1,
  },
  track: {
    flexDirection: "row",
    gap: 4,
    padding: 4,
  },
  trackDark: { backgroundColor: semantics.foreground },
  trackLight: { backgroundColor: semantics.muted },
  // Positions the indicator relative to the whole wrapper, not inside the
  // track's padding box — same reason the web version wraps in a `relative`
  // div (avoids an off-by-padding on the first segment).
  // It also draws the background: on the track it would cover the indicator.
  wrapper: { borderRadius: 999, position: "relative" },
})
