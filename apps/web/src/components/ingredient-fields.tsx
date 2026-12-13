import { X } from "lucide-react"
import { useState } from "react"

export type IngredientFieldRow = {
  id: string
  name: string
  qty: string
  unit: string
}

export type IngredientFieldsProps = {
  rows?: ReadonlyArray<IngredientFieldRow>
  defaultRows?: ReadonlyArray<IngredientFieldRow>
  onChange?: (rows: IngredientFieldRow[]) => void
  addLabel?: string
  className?: string
}

const inputBase =
  "h-12 min-w-0 w-full rounded-[14px] border-[1.5px] border-input bg-input-background px-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-3 focus:ring-accent"

export function IngredientFields({
  rows: controlledRows,
  defaultRows = [],
  onChange,
  addLabel = "+ Add ingredient",
  className,
}: IngredientFieldsProps) {
  const [internalRows, setInternalRows] = useState<IngredientFieldRow[]>(() => [...defaultRows])
  const [nextId, setNextId] = useState(defaultRows.length + 1)
  const rows = controlledRows ?? internalRows

  function commit(next: IngredientFieldRow[]) {
    if (controlledRows === undefined) setInternalRows(next)
    onChange?.(next)
  }

  function updateField(id: string, field: "name" | "qty" | "unit", value: string) {
    commit(rows.map((row) => (row.id === id ? { ...row, [field]: value } : row)))
  }

  function removeRow(id: string) {
    commit(rows.filter((row) => row.id !== id))
  }

  function addRow() {
    const id = `ing-${nextId}`
    setNextId((n) => n + 1)
    commit([...rows, { id, name: "", qty: "", unit: "" }])
  }

  const countLabel = `${rows.length} ${rows.length === 1 ? "ingredient" : "ingredients"}`

  return (
    <div
      className={`flex w-full flex-col gap-4 rounded-3xl border border-border bg-surface p-5 sm:p-7 ${className ?? ""}`}
    >
      <div className="text-xs uppercase tracking-[0.06em] text-forest-700">
        Dynamic fields · Ingredients
      </div>

      {/* Desktop/tablet header labels */}
      <div className="hidden grid-cols-[minmax(0,1fr)_72px_84px_40px] gap-2 text-xs font-semibold text-forest-700 sm:grid">
        <span>Ingredient</span>
        <span>Qty</span>
        <span>Unit</span>
        <span />
      </div>

      <div className="flex flex-col gap-2.5">
        {rows.map((row) => (
          <div
            key={row.id}
            className="grid grid-cols-[1fr_1fr_40px] gap-2 rounded-2xl border border-border bg-background/60 p-2.5 sm:grid-cols-[minmax(0,1fr)_72px_84px_40px] sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0"
          >
            <input
              value={row.name}
              onChange={(e) => updateField(row.id, "name", e.target.value)}
              placeholder="Ingredient"
              aria-label="Ingredient name"
              className={`${inputBase} col-span-3 sm:col-span-1`}
            />
            <input
              value={row.qty}
              onChange={(e) => updateField(row.id, "qty", e.target.value)}
              placeholder="0"
              aria-label="Quantity"
              className={`${inputBase} tabular-nums`}
            />
            <input
              value={row.unit}
              onChange={(e) => updateField(row.id, "unit", e.target.value)}
              placeholder="unit"
              aria-label="Unit"
              className={inputBase}
            />
            <button
              type="button"
              onClick={() => removeRow(row.id)}
              aria-label={`Remove ${row.name || "ingredient"}`}
              className="inline-flex h-12 w-10 items-center justify-center rounded-[14px] bg-muted text-primary transition-colors hover:bg-rust-300 hover:text-destructive focus-visible:ring-3 focus-visible:ring-accent focus-visible:outline-none"
            >
              <X className="size-4" />
            </button>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={addRow}
        className="h-12 w-full rounded-[14px] border-[1.5px] border-dashed border-forest-400 bg-transparent text-sm font-semibold text-primary transition-colors hover:bg-background focus-visible:ring-3 focus-visible:ring-accent focus-visible:outline-none"
      >
        {addLabel}
      </button>

      <span className="text-2xs uppercase tracking-[0.06em] tabular-nums text-forest-700">
        {countLabel}
      </span>
    </div>
  )
}
