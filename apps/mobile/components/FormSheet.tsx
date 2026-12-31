import type { ReactNode } from "react"
import { StyleSheet, View } from "react-native"
import { Button } from "./Button"
import { Sheet } from "./Sheet"

// RN mirror of apps/web/src/components/form-sheet.tsx — a form over the screen.
// The fields scroll and the button stays in reach, also above the keyboard.
// Render it inside a Presence, so it can leave the way it came.
export type FormSheetProps = {
  title: string
  description?: ReactNode
  submitLabel: string
  onSubmit: () => void
  onClose: () => void
  children: ReactNode
}

export function FormSheet({
  title,
  description,
  submitLabel,
  onSubmit,
  onClose,
  children,
}: FormSheetProps) {
  return (
    <Sheet
      open
      title={title}
      description={description}
      onClose={onClose}
      footer={<Button onPress={onSubmit}>{submitLabel}</Button>}
    >
      <View style={styles.fields}>{children}</View>
    </Sheet>
  )
}

const styles = StyleSheet.create({ fields: { gap: 16 } })
