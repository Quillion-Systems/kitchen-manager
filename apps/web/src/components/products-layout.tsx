import type { ReactNode } from "react"
import { Breadcrumbs } from "./breadcrumbs"
import { EmptyState } from "./empty-state"

// The Products page: the list stays on the left and the open product on the
// right. Below `lg` there's room for one, so an open product replaces the list
// and a "Products" button goes back. Give each product its own URL and pass it
// as `children`; with none open, pass null.
export type ProductsLayoutProps = {
  list: ReactNode
  children?: ReactNode
  // Name of the open product, for the way back.
  productName?: string
  onBack?: () => void
  className?: string
}

export function ProductsLayout({
  list,
  children,
  productName = "Product",
  onBack,
  className,
}: ProductsLayoutProps) {
  const open = !!children
  return (
    <div
      className={`mx-auto grid w-full max-w-6xl items-start gap-6 lg:grid-cols-[minmax(240px,300px)_minmax(0,1fr)] ${className ?? ""}`}
    >
      <div className={`min-w-0 lg:sticky lg:top-8 ${open ? "hidden lg:block" : ""}`}>{list}</div>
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
      ) : (
        <EmptyState className="hidden lg:block">Pick a product to see its details.</EmptyState>
      )}
    </div>
  )
}
