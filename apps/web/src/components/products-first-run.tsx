import { Barcode, Plus, Refrigerator } from "lucide-react"
import { Button } from "./button"

// What Pantry shows a household that has nothing in it yet: the ways to add the
// first thing, including a few staples to start from.

export type ProductsFirstRunProps = {
  // Opens the add form. A staple opens it filled in, to say how much there is.
  onNew: (name: string) => void
  onScan?: () => void
  // Staples to start from.
  suggestions?: ReadonlyArray<string>
  className?: string
}

const STAPLES = ["Milk", "Eggs", "Bread", "Rice", "Butter"]

export function ProductsFirstRun({
  onNew,
  onScan,
  suggestions = STAPLES,
  className,
}: ProductsFirstRunProps) {
  return (
    <section
      className={`flex flex-col items-center gap-3 rounded-3xl border border-dashed border-input px-6 py-14 text-center ${className ?? ""}`}
    >
      <span className="mb-1 grid size-16 place-items-center rounded-full bg-soft text-primary">
        <Refrigerator aria-hidden="true" className="size-7" />
      </span>
      <h2 className="text-2xl font-extrabold tracking-tight text-foreground">
        What's in your kitchen?
      </h2>
      <p className="max-w-[42ch] text-base text-muted-foreground">
        Start with something you buy every week.
      </p>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        <Button variant="accent" onClick={() => onNew("")}>
          <Plus aria-hidden="true" className="size-4" />
          Add an item
        </Button>
        {onScan ? (
          <Button variant="white" onClick={onScan}>
            <Barcode aria-hidden="true" className="size-4" />
            Scan a barcode
          </Button>
        ) : null}
      </div>
      {suggestions.length ? (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <span className="w-full pb-1 text-sm text-muted-foreground">
            Or start with one of these
          </span>
          {suggestions.map((staple) => (
            <Button
              key={staple}
              variant="soft"
              size="sm"
              aria-label={`Add ${staple}`}
              onClick={() => onNew(staple)}
              className="h-11 px-4"
            >
              {staple}
            </Button>
          ))}
        </div>
      ) : null}
    </section>
  )
}
