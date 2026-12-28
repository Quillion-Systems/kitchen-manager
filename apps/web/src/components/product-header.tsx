import { PencilLine } from "lucide-react"
import { useState } from "react"
import { ActionMenu, type ActionMenuItem } from "./action-menu"
import { Badge } from "./badge"
import { Button } from "./button"
import { Dialog } from "./dialog"
import { ProductImage } from "./product-image"

// The top of a product page: brand, name, tags and barcode, with edit and
// delete. Long names step down a size and wrap, and extra tags fold behind
// "+4 more". Delete asks first, and says what happens to recipes and meal plans.

export type ProductHeaderProps = {
  name: string
  brand?: string | null
  barcode?: string | null
  isNonFood?: boolean
  tags?: ReadonlyArray<string>
  imageUrl?: string | null
  // Shows the picture beside the name, or an icon when there isn't one.
  showImage?: boolean
  onEdit?: () => void
  onEditUnits?: () => void
  onDelete?: () => void
  className?: string
}

const TAG_LIMIT = 5
const LONG_NAME = 48

export function ProductHeader({
  name,
  brand,
  barcode,
  isNonFood = false,
  tags = [],
  imageUrl,
  showImage = false,
  onEdit,
  onEditUnits,
  onDelete,
  className,
}: ProductHeaderProps) {
  const [allTags, setAllTags] = useState(false)
  const [confirming, setConfirming] = useState(false)

  const shown = allTags ? tags : tags.slice(0, TAG_LIMIT)
  const hidden = tags.length - TAG_LIMIT
  const bare = !brand && !barcode && !isNonFood && tags.length === 0

  const menu: ActionMenuItem[] = []
  if (onEditUnits) menu.push({ label: "Edit units", onSelect: onEditUnits })
  if (onDelete) {
    if (menu.length) menu.push({ type: "divider" })
    menu.push({ label: "Delete product", destructive: true, onSelect: () => setConfirming(true) })
  }

  return (
    <header className={`flex items-start justify-between gap-3 ${className ?? ""}`}>
      {showImage ? (
        <ProductImage
          size="lg"
          src={imageUrl}
          tags={tags}
          isNonFood={isNonFood}
          className="xl:mr-2"
        />
      ) : null}
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        {brand ? (
          <p className="text-sm font-semibold break-words text-forest-700">{brand}</p>
        ) : null}
        <h1
          className={`font-extrabold break-words text-foreground ${
            name.length > LONG_NAME ? "text-xl" : "text-3xl"
          }`}
        >
          {name}
        </h1>
        {bare ? (
          onEdit ? (
            <button
              type="button"
              onClick={onEdit}
              className="min-h-9 self-start rounded-md text-sm font-semibold text-primary underline underline-offset-2 outline-none focus-visible:ring-3 focus-visible:ring-accent"
            >
              Add brand, tags and details
            </button>
          ) : null
        ) : (
          <div className="flex flex-wrap items-center gap-1.5">
            {isNonFood ? <Badge variant="neutral">Non-food</Badge> : null}
            {shown.map((tag) => (
              <Badge key={tag} variant="soft">
                {tag}
              </Badge>
            ))}
            {hidden > 0 ? (
              <button
                type="button"
                aria-expanded={allTags}
                onClick={() => setAllTags((open) => !open)}
                className="min-h-7 rounded-full px-2 text-xs font-bold text-primary underline underline-offset-2 outline-none focus-visible:ring-3 focus-visible:ring-accent"
              >
                {allTags ? "Show fewer" : `+${hidden} more`}
              </button>
            ) : null}
            {barcode ? (
              <span className="text-xs tabular-nums text-muted-foreground">{barcode}</span>
            ) : null}
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {onEdit ? (
          <Button
            variant="white"
            size="sm"
            aria-label={`Edit ${name}`}
            onClick={onEdit}
            className="h-11 max-sm:w-11 max-sm:px-0"
          >
            <PencilLine aria-hidden="true" className="size-4" />
            <span className="max-sm:hidden">Edit</span>
          </Button>
        ) : null}
        {menu.length ? <ActionMenu label="Product options" align="end" items={menu} /> : null}
      </div>

      <Dialog
        mode="modal"
        open={confirming}
        title={`Delete ${name}?`}
        description="Past recipes and meal plan entries stay readable. They'll show the old name as plain text."
        cancelLabel="Keep product"
        confirmLabel="Delete product"
        onClose={() => setConfirming(false)}
        onConfirm={() => {
          setConfirming(false)
          onDelete?.()
        }}
      />
    </header>
  )
}
