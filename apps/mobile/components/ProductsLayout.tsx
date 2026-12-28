import { semantics } from "@kitchen-manager/design-tokens"
import type { ReactNode } from "react"
import { ScrollView, StyleSheet, useWindowDimensions, View, type ViewStyle } from "react-native"
import { Breadcrumbs } from "./Breadcrumbs"

// RN mirror of apps/web/src/components/products-layout.tsx — the Products page.
// The list has it to itself until a product opens. From 1024 (a tablet on its
// side) the list then moves to the left and the product sits on the right. On
// phones the product replaces the list and a "Products" button goes back.
//
// It fills its parent; the list and the product each scroll by themselves, so
// don't put it in a ScrollView. The list stays mounted behind an open product,
// which keeps its search and scroll position.

// Same width as the web's `lg` breakpoint.
export const WIDE_LAYOUT_WIDTH = 1024

export type ProductsLayoutProps = {
  list: ReactNode
  // The open product; null shows the list.
  children?: ReactNode
  // Name of the open product, for the way back.
  productName?: string
  onBack?: () => void
  // A Toast, floated above everything else, e.g. after adding a product.
  toast?: ReactNode
  style?: ViewStyle
}

export function ProductsLayout({
  list,
  children,
  productName = "Product",
  onBack,
  toast,
  style,
}: ProductsLayoutProps) {
  const wide = useWindowDimensions().width >= WIDE_LAYOUT_WIDTH
  const open = !!children

  return (
    <View style={[styles.root, style]}>
      <View style={open ? (wide ? styles.side : styles.hidden) : styles.fill}>{list}</View>
      {open ? (
        <ScrollView
          style={styles.fill}
          contentContainerStyle={styles.detail}
          keyboardShouldPersistTaps="handled"
        >
          {wide ? (
            <View style={styles.card}>{children}</View>
          ) : (
            <>
              <Breadcrumbs
                items={[
                  { id: "products", label: "Products", onPress: onBack },
                  { id: "product", label: productName },
                ]}
              />
              {children}
            </>
          )}
        </ScrollView>
      ) : null}
      {toast ? (
        <View
          pointerEvents="box-none"
          style={[styles.toast, wide || open ? styles.toastLow : null]}
        >
          {toast}
        </View>
      ) : null}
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
  detail: { gap: 20, paddingBottom: 24 },
  fill: { flex: 1, minWidth: 0 },
  hidden: { display: "none" },
  root: {
    alignSelf: "center",
    flex: 1,
    flexDirection: "row",
    gap: 24,
    maxWidth: 1152,
    width: "100%",
  },
  side: { width: 300 },
  // Clear of the search box under the list.
  toast: { alignItems: "center", bottom: 132, left: 0, position: "absolute", right: 0 },
  toastLow: { bottom: 16 },
})
