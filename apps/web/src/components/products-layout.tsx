import type { ReactNode } from "react"
import { Breadcrumbs } from "./breadcrumbs"

// The Products page. The list has it to itself until a product opens; then, from
// `lg`, the list moves to the left and the product sits on the right. Below that
// there's room for one, so an open product replaces the list and a "Products"
// button goes back. Give each product its own URL and pass it as `children`;
// with none open, pass null.
export type ProductsLayoutProps = {
  list: ReactNode
  children?: ReactNode
  // Name of the open product, for the way back.
  productName?: string
  onBack?: () => void
  // A Toast, floated above everything else, e.g. after adding a product.
  toast?: ReactNode
  className?: string
}

export function ProductsLayout({
  list,
  children,
  productName = "Product",
  onBack,
  toast,
  className,
}: ProductsLayoutProps) {
  const open = !!children
  return (
    <div
      className={`mx-auto w-full max-w-6xl ${
        open ? "grid items-start gap-6 lg:grid-cols-[minmax(240px,300px)_minmax(0,1fr)]" : ""
      } ${className ?? ""}`}
    >
      {/* Beside a product the list is as tall as the window, less AppNav's
          padding, and scrolls by itself. `z-10` keeps its filters above the
          product. */}
      <div
        className={`min-w-0 ${open ? "hidden lg:sticky lg:top-8 lg:z-10 lg:block lg:h-[calc(100dvh-64px)]" : ""}`}
      >
        {list}
      </div>
      {open ? (
        <div className="flex min-w-0 flex-col gap-5">
          <Breadcrumbs
            compact
            className="lg:hidden"
            items={[
              { id: "products", label: "Products", onClick: onBack },
              { id: "product", label: productName },
            ]}
          />
          <div className="min-w-0 lg:rounded-3xl lg:border lg:border-border lg:bg-surface lg:p-6">
            {children}
          </div>
        </div>
      ) : null}
      {toast ? (
        <div className="fixed inset-x-3 bottom-24 z-30 flex justify-center md:bottom-8">
          {toast}
        </div>
      ) : null}
    </div>
  )
}
