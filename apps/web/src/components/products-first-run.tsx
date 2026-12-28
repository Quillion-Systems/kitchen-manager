import { Barcode, Plus } from "lucide-react"
import { useState } from "react"
import { Button } from "./button"
import { Dialog } from "./dialog"
import { Input } from "./input"

// What the Products page shows a household that has none yet: ways to add the
// first one, including a few staples in one tap.

export type ProductsFirstRunProps = {
  onAdd?: (name: string) => void
  onScan?: () => void
  // Staples offered in one tap.
  suggestions?: ReadonlyArray<string>
  className?: string
}

const STAPLES = ["Milk", "Eggs", "Bread", "Rice", "Butter"]

export function ProductsFirstRun({
  onAdd,
  onScan,
  suggestions = STAPLES,
  className,
}: ProductsFirstRunProps) {
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState("")

  function submit() {
    const trimmed = name.trim()
    if (!trimmed) return
    setAdding(false)
    setName("")
    onAdd?.(trimmed)
  }

  return (
    <section
      className={`flex flex-col items-center gap-3 rounded-3xl border border-dashed border-input px-6 py-14 text-center ${className ?? ""}`}
    >
      <h2 className="text-2xl font-extrabold tracking-tight text-foreground">
        What's in your kitchen?
      </h2>
      <p className="max-w-[42ch] text-base text-muted-foreground">
        Start with something you buy every week. A name is enough; you can fill in the rest later.
      </p>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        {onAdd ? (
          <Button variant="accent" onClick={() => setAdding(true)}>
            <Plus aria-hidden="true" className="size-4" />
            Add a product
          </Button>
        ) : null}
        {onScan ? (
          <Button variant="white" onClick={onScan}>
            <Barcode aria-hidden="true" className="size-4" />
            Scan a barcode
          </Button>
        ) : null}
      </div>
      {onAdd && suggestions.length ? (
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <span className="text-sm text-muted-foreground">Or add in one tap:</span>
          {suggestions.map((staple) => (
            <Button
              key={staple}
              variant="soft"
              size="sm"
              aria-label={`Add ${staple}`}
              onClick={() => onAdd(staple)}
            >
              {staple}
            </Button>
          ))}
        </div>
      ) : null}

      <Dialog
        mode="modal"
        open={adding}
        title="Add a product"
        description="Just the name for now. Fill in the rest on its page."
        confirmLabel="Add product"
        confirmTone="primary"
        onConfirm={submit}
        onClose={() => setAdding(false)}
      >
        <form
          onSubmit={(event) => {
            event.preventDefault()
            submit()
          }}
          className="flex flex-col gap-2 text-left"
        >
          <label htmlFor="first-product-name" className="text-sm font-bold text-foreground">
            Name
          </label>
          <Input
            id="first-product-name"
            autoFocus
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </form>
      </Dialog>
    </section>
  )
}
