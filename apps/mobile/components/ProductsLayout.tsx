import { semantics } from "@kitchen-manager/design-tokens"
import type { ReactNode } from "react"
import { StyleSheet, Text, useWindowDimensions, View, type ViewStyle } from "react-native"
import { Breadcrumbs } from "./Breadcrumbs"
import { EmptyState } from "./EmptyState"

// RN mirror of apps/web/src/components/products-layout.tsx — the Products page.
// On phones an open product replaces the list and a "Products" button goes back.
// From 1024 (a tablet on its side) the list stays on the left and the open
// product sits on the right.

// Same width as the web's `lg` breakpoint.
export const WIDE_LAYOUT_WIDTH = 1024

export type ProductsLayoutProps = {
  list: ReactNode
  // The open product; null shows the list.
  children?: ReactNode
  // Name of the open product, for the way back.
  productName?: string
  onBack?: () => void
  style?: ViewStyle
}

export function ProductsLayout({
  list,
  children,
  productName = "Product",
  onBack,
  style,
}: ProductsLayoutProps) {
  const wide = useWindowDimensions().width >= WIDE_LAYOUT_WIDTH

  if (wide) {
    return (
      <View style={[styles.wide, style]}>
        <View style={styles.list}>{list}</View>
        <View style={styles.detail}>
          {children ? (
            <View style={styles.card}>{children}</View>
          ) : (
            <EmptyState>
              <Text>Pick a product to see its details.</Text>
            </EmptyState>
          )}
        </View>
      </View>
    )
  }

  if (!children) return <View style={style}>{list}</View>
  return (
    <View style={[styles.narrow, style]}>
      <Breadcrumbs
        items={[
          { id: "products", label: "Products", onPress: onBack },
          { id: "product", label: productName },
        ]}
      />
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: semantics.surface,
    borderColor: semantics.border,
    borderRadius: 24,
    borderWidth: 1,
    padding: 24,
  },
  detail: { flex: 1, minWidth: 0 },
  list: { width: 300 },
  narrow: { gap: 20 },
  wide: {
    alignItems: "flex-start",
    alignSelf: "center",
    flexDirection: "row",
    gap: 24,
    maxWidth: 1152,
    width: "100%",
  },
})
