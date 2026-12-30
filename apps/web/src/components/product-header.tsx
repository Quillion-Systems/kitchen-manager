import { useState } from "react"
import { ActionMenu, type ActionMenuItem } from "./action-menu"
import { useActionSlot } from "./action-slot"
import { Badge } from "./badge"
import { Dialog } from "./dialog"
import { ProductImage } from "./product-image"

// The top of a product page: brand, name and tags, with edit and delete in one menu. Long names step down a size and wrap, and extra tags fold behind
// "+4 more". Delete asks first, and says what happens to recipes and meal plans.

export type ProductHeaderProps = {
  name: string
  brand?: string | null
  isNonFood?: boolean
  tags?: ReadonlyArray<string>
  imageUrl?: string | null
  // Shows the picture beside the name, or an icon when there isn't one.
  showImage?: boolean
  onEdit?: () => void
  onDelete?: () => void
  // Keeps the picture small at every width, for a Drawer.
  compact?: boolean
  className?: string
}

const TAG_LIMIT = 5
const LONG_NAME = 48

export function ProductHeader({
  name,
  brand,
  isNonFood = false,
  tags = [],
  imageUrl,
  showImage = false,
  onEdit,
  onDelete,
  compact = false,
  className,
}: ProductHeaderProps) {
  const [allTags, setAllTags] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const { inBar, place } = useActionSlot()

  const shown = allTags ? tags : tags.slice(0, TAG_LIMIT)
  const hidden = tags.length - TAG_LIMIT
  const bare = !brand && !isNonFood && tags.length === 0

  const menu: ActionMenuItem[] = []
  if (onEdit) menu.push({ label: "Edit", onSelect: onEdit })
  if (onDelete) {
    if (menu.length) menu.push({ type: "divider" })
    menu.push({ label: "Delete", destructive: true, onSelect: () => setConfirming(true) })
  }

  const info = (
    <>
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
        </div>
      )}
    </>
  )

  return (
    <header
      className={`flex gap-3 ${inBar ? "flex-wrap items-center gap-y-4" : "items-start justify-between"} ${className ?? ""}`}
    >
      {showImage ? (
        <ProductImage
          size="lg"
          src={imageUrl}
          tags={tags}
          isNonFood={isNonFood}
          className={compact ? "size-16! rounded-2xl!" : "xl:mr-2"}
        />
      ) : null}
      <div className={`flex min-w-0 flex-1 flex-col ${inBar ? "gap-1" : "gap-2"}`}>
        {brand ? (
          <p className="text-sm font-semibold break-words text-forest-700">{brand}</p>
        ) : null}
        <h1
          className={`font-extrabold break-words text-foreground ${
            name.length > LONG_NAME ? "text-lg" : "text-2xl"
          }`}
        >
          {name}
        </h1>
        {inBar ? null : info}
      </div>

      {place(
        menu.length ? (
          <ActionMenu label="Product options" align="end" items={menu} className="shrink-0" />
        ) : null,
      )}

      {/* On a line of its own, as wide as the page. */}
      {inBar ? <div className="w-full">{info}</div> : null}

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
