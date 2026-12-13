import { Check } from "lucide-react"
import { useState } from "react"
import { Button } from "./button"
import { Stepper } from "./stepper"

export type WizardStorageOption = {
  id: string
  label: string
  note: string
}

export type WizardGroceryItem = {
  id: string
  name: string
  qty: number
  unit: string
}

export type FormWizardProps = {
  locations: ReadonlyArray<WizardStorageOption>
  initialItems: ReadonlyArray<WizardGroceryItem>
  defaultStep?: 1 | 2 | 3
  defaultCompleted?: boolean
  onComplete?: (payload: { locationId: string; items: ReadonlyArray<WizardGroceryItem> }) => void
  className?: string
}

const STEP_LABELS = ["Storage", "Items", "Review"] as const

export function FormWizard({
  locations,
  initialItems,
  defaultStep = 1,
  defaultCompleted = false,
  onComplete,
  className,
}: FormWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3>(defaultStep)
  const [completed, setCompleted] = useState(defaultCompleted)
  const [locationId, setLocationId] = useState(locations[0]?.id ?? "")
  const [items, setItems] = useState<WizardGroceryItem[]>(() => [...initialItems])

  const selectedLocation = locations.find((l) => l.id === locationId) ?? locations[0]

  function updateQty(id: string, nextQty: number) {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, qty: Math.max(0, nextQty) } : item)),
    )
  }

  function handleNext() {
    if (step === 1) setStep(2)
    else if (step === 2) setStep(3)
    else {
      setCompleted(true)
      onComplete?.({ locationId, items })
    }
  }

  function handleReset() {
    setStep(1)
    setCompleted(false)
    setItems([...initialItems])
  }

  return (
    <div
      className={`flex w-full flex-col gap-4 rounded-3xl border border-border bg-surface p-5 sm:p-7 ${className ?? ""}`}
    >
      {/* Stepper indicator */}
      <ol className="flex flex-wrap items-center gap-2.5">
        {STEP_LABELS.map((label, idx) => {
          const num = idx + 1
          const past = completed || num < step
          const current = !completed && num === step
          return (
            <li key={label} className="flex items-center gap-2.5">
              <span
                className={`inline-flex size-9 items-center justify-center rounded-full text-sm font-semibold tabular-nums ${
                  past || current ? "bg-primary text-accent" : "bg-muted text-forest-700"
                }`}
              >
                {past ? <Check className="size-4 stroke-[2.75]" /> : num}
              </span>
              <span
                className={`text-sm font-semibold ${
                  past || current ? "text-foreground" : "text-muted-foreground"
                }`}
              >
                {label}
              </span>
              {idx < STEP_LABELS.length - 1 ? (
                <span
                  aria-hidden="true"
                  className={`hidden h-0.5 w-8 rounded-full sm:inline-block ${
                    past ? "bg-primary" : "bg-border"
                  }`}
                />
              ) : null}
            </li>
          )
        })}
      </ol>

      {/* Active step body */}
      <div className="flex min-h-60 flex-col gap-3.5 rounded-3xl border border-border bg-input-background p-4 sm:p-6">
        {completed ? (
          <div className="my-auto flex flex-col items-center justify-center gap-2.5 py-4 text-center">
            <span className="flex size-14 items-center justify-center rounded-[18px] bg-accent text-2xl font-extrabold text-accent-foreground">
              ✓
            </span>
            <h3 className="text-xl font-extrabold tracking-tight text-foreground">
              Pantry restocked.
            </h3>
            <p className="text-sm text-muted-foreground">
              Added {items.length} grocery items into {selectedLocation?.label}.
            </p>
            <Button variant="secondary" size="md" onClick={handleReset} className="mt-1 text-sm">
              Log more groceries
            </Button>
          </div>
        ) : step === 1 ? (
          <>
            <h3 className="text-lg font-extrabold tracking-tight text-foreground">
              Where are you putting groceries away?
            </h3>
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
              {locations.map((loc) => {
                const active = loc.id === locationId
                return (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => setLocationId(loc.id)}
                    aria-pressed={active}
                    className={`flex min-h-16 items-center gap-3 rounded-2xl border-[1.5px] p-3.5 text-left transition-colors outline-none focus-visible:ring-3 focus-visible:ring-accent ${
                      active
                        ? "border-primary bg-surface"
                        : "border-border bg-transparent hover:bg-surface/60"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${
                        active ? "border-primary" : "border-input"
                      }`}
                    >
                      <span
                        className={`size-2.5 rounded-full bg-primary ${
                          active ? "opacity-100" : "opacity-0"
                        }`}
                      />
                    </span>
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="truncate text-sm font-bold text-foreground">
                        {loc.label}
                      </span>
                      <span className="truncate text-xs text-forest-700">{loc.note}</span>
                    </span>
                  </button>
                )
              })}
            </div>
          </>
        ) : step === 2 ? (
          <>
            <h3 className="text-lg font-extrabold tracking-tight text-foreground">
              What did you pick up?
            </h3>
            <div className="divide-y divide-muted">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-2.5"
                >
                  <span className="text-base font-semibold text-foreground">{item.name}</span>
                  <div className="flex items-center gap-3">
                    <span className="min-w-14 text-right text-sm font-semibold tabular-nums text-foreground">
                      {item.qty} {item.unit}
                    </span>
                    <Stepper
                      value={item.qty}
                      min={0}
                      onChange={(next) => updateQty(item.id, next)}
                      decrementLabel={`Decrease ${item.name}`}
                      incrementLabel={`Increase ${item.name}`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <>
            <h3 className="text-lg font-extrabold tracking-tight text-foreground">
              Check and confirm
            </h3>
            <dl className="divide-y divide-muted">
              <div className="flex items-center justify-between gap-3 py-2 text-sm">
                <dt className="text-forest-700">Storage location</dt>
                <dd className="font-bold text-foreground">{selectedLocation?.label}</dd>
              </div>
              {items.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <dt className="text-forest-700">{item.name}</dt>
                  <dd className="font-semibold tabular-nums text-foreground">
                    {item.qty} {item.unit}
                  </dd>
                </div>
              ))}
            </dl>
          </>
        )}
      </div>

      {!completed ? (
        <div className="flex items-center justify-between gap-3">
          <Button
            variant="white"
            size="md"
            disabled={step === 1}
            onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
            className="border-input px-5 text-sm text-primary"
          >
            Back
          </Button>
          <Button variant="primary" size="md" onClick={handleNext} className="px-6 text-sm">
            {step === 3 ? "Add to pantry" : "Continue"}
          </Button>
        </div>
      ) : null}
    </div>
  )
}
