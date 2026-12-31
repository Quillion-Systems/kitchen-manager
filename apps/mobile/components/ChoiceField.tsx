import { fontSizes, mobileFonts, semantics } from "@kitchen-manager/design-tokens"
import type { LucideIcon } from "lucide-react-native"
import { Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native"

// A field that opens a choice (see ChoicePanel). Looks like the text fields
// around it.
export type ChoiceFieldProps = {
  label: string
  // What's picked; null shows the placeholder.
  value: string | null
  placeholder: string
  icon: LucideIcon
  open: boolean
  onPress: () => void
  style?: ViewStyle
}

export function ChoiceField({
  label,
  value,
  placeholder,
  icon: Icon,
  open,
  onPress,
  style,
}: ChoiceFieldProps) {
  return (
    <View style={[styles.root, style]}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityValue={{ text: value ?? placeholder }}
        accessibilityState={{ expanded: open }}
        onPress={onPress}
        style={({ pressed }) => [styles.field, pressed && styles.pressed]}
      >
        <Text numberOfLines={1} style={[styles.value, !value && styles.placeholder]}>
          {value ?? placeholder}
        </Text>
        <Icon size={18} color={semantics.primary} />
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  field: {
    alignItems: "center",
    backgroundColor: semantics.inputBackground,
    borderColor: semantics.input,
    borderRadius: 16,
    borderWidth: 1.5,
    flexDirection: "row",
    gap: 12,
    height: 52,
    justifyContent: "space-between",
    paddingHorizontal: 16,
  },
  label: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansMedium,
    fontSize: fontSizes.sm,
  },
  placeholder: { color: semantics.mutedForeground },
  pressed: { borderColor: semantics.primary },
  root: { gap: 8 },
  value: {
    color: semantics.foreground,
    flexShrink: 1,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.base,
  },
})
