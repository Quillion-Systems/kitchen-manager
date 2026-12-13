import { useState } from "react"

export type QuantityPadProps = {
  itemName?: string
  units?: ReadonlyArray<string>
  defaultUnit?: string
  defaultValue?: string
  defaultSaved?: boolean
  onSave?: (payload: { amount: number; unit: string }) => void
  className?: string
}

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "Clear", "0", "⌫"] as const

export function QuantityPad({
  itemName = "Sourdough bread flour",
  units = ["g", "ml", "pcs", "oz"],
  defaultUnit = "g",
  defaultValue = "500",
  defaultSaved = false,
  onSave,
  className,
}: QuantityPadProps) {
  const [raw, setRaw] = useState(defaultValue)
  const [unit, setUnit] = useState(defaultUnit)
  const [saved, setSaved] = useState(defaultSaved)

  function handleKey(key: (typeof KEYS)[number]) {
    if (saved) return
    if (key === "Clear") {
      setRaw("")
      return
    }
    if (key === "⌫") {
      setRaw((prev) => prev.slice(0, -1))
      return
    }
    if (raw.length >= 5) return
    const next = raw === "0" ? key : raw + key
    setRaw(next)
  }

  const numericAmount = Number(raw || "0")

  function handleSave() {
    if (numericAmount <= 0) return
    setSaved(true)
    onSave?.({ amount: numericAmount, unit })
  }

  return (
    <div
      className={`flex w-full flex-col gap-4 rounded-3xl bg-primary p-5 text-cream-50 sm:p-7 ${className ?? ""}`}
    >
      <div className="text-xs uppercase tracking-[0.06em] text-forest-400">
        Quick entry · Pantry amount
      </div>

      {saved ? (
        <div className="flex flex-col gap-3.5 py-6">
          <span className="flex size-16 items-center justify-center rounded-[20px] bg-accent text-4xl font-extrabold text-primary">
            ✓
          </span>
          <h3 className="text-3xl font-extrabold leading-tight tracking-tight text-cream-50">
            Updated pantry.
          </h3>
          <p className="text-sm text-soft">
            {itemName} is now set to{" "}
            <span className="font-bold tabular-nums text-accent">
              {numericAmount} {unit}
            </span>
            .
          </p>
          <button
            type="button"
            onClick={() => setSaved(false)}
            className="mt-1 h-14 rounded-full border-[1.5px] border-forest-700 bg-transparent text-base font-semibold text-cream-50 transition-colors hover:border-soft focus-visible:ring-3 focus-visible:ring-accent focus-visible:outline-none"
          >
            Adjust amount
          </button>
        </div>
      ) : (
        <>
          <div className="flex flex-col items-center gap-2 text-center">
            <span className="text-sm font-semibold text-soft">{itemName}</span>
            <div className="flex items-baseline justify-center gap-1.5 py-1">
              <span className="text-4xl font-extrabold tracking-tight tabular-nums text-accent">
                {raw || "0"}
              </span>
              <span className="text-lg font-semibold text-soft">{unit}</span>
            </div>
            <div className="flex flex-wrap justify-center gap-1.5">
              {units.map((u) => {
                const active = u === unit
                return (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setUnit(u)}
                    aria-pressed={active}
                    className={`h-8 rounded-full px-3 text-xs font-bold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-accent ${
                      active
                        ? "bg-accent text-accent-foreground"
                        : "bg-foreground text-soft hover:text-cream-50"
                    }`}
                  >
                    {u}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {KEYS.map((key) => {
              const isUtility = key === "Clear" || key === "⌫"
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleKey(key)}
                  className={`h-14 rounded-[20px] font-semibold tabular-nums transition-transform outline-none focus-visible:ring-3 focus-visible:ring-accent active:scale-95 sm:h-16 ${
                    isUtility
                      ? "bg-transparent text-sm text-soft hover:bg-forest-900/50"
                      : "bg-foreground text-xl text-cream-50 hover:bg-forest-900"
                  }`}
                >
                  {key}
                </button>
              )
            })}
          </div>

          <button
            type="button"
            disabled={numericAmount <= 0}
            onClick={handleSave}
            className="h-12 w-full rounded-full bg-accent text-base font-bold text-accent-foreground transition-colors hover:bg-lime-600 focus-visible:ring-3 focus-visible:ring-cream-50 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
          >
            Save to pantry
          </button>
        </>
      )}
    </div>
  )
}
