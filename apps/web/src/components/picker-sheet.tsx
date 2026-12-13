import { Check } from "lucide-react"

export type PickerSheetOption = {
  value: string
  label: string
  note?: string
  disabled?: boolean
}

export type PickerSheetProps = {
  title: string
  options: ReadonlyArray<PickerSheetOption>
  value: string
  onValueChange: (value: string) => void
  onClose?: () => void
  open?: boolean
  // "inline" renders the sheet inside a layout card; "modal" renders a fixed
  // backdrop + bottom sheet on phone/tablet and a centered dialog on desktop.
  mode?: "inline" | "modal"
  className?: string
}

export function PickerSheet({
  title,
  options,
  value,
  onValueChange,
  onClose,
  open = true,
  mode = "inline",
  className,
}: PickerSheetProps) {
  if (!open) return null

  const sheet = (
    <div
      role="dialog"
      aria-label={title}
      className={`flex w-full flex-col gap-1.5 rounded-t-3xl rounded-b-2xl bg-surface px-4 pt-2.5 pb-4 shadow-xl sm:rounded-3xl ${className ?? ""}`}
    >
      <span aria-hidden="true" className="mx-auto h-1.5 w-10 rounded-full bg-input sm:hidden" />
      <div className="flex items-center justify-between px-1 pt-2 pb-1.5">
        <h3 className="text-lg font-extrabold tracking-tight text-foreground">{title}</h3>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="rounded-full px-2.5 py-1 text-xs font-semibold text-forest-700 hover:bg-muted focus-visible:ring-3 focus-visible:ring-accent focus-visible:outline-none"
          >
            Done
          </button>
        ) : null}
      </div>
      <div className="flex flex-col gap-1">
        {options.map((option) => {
          const selected = option.value === value
          return (
            <button
              key={option.value}
              type="button"
              disabled={option.disabled}
              onClick={() => {
                onValueChange(option.value)
                onClose?.()
              }}
              className={`flex h-14 w-full items-center justify-between gap-3 rounded-2xl px-4 text-left text-base font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-50 ${
                selected ? "bg-primary text-accent" : "text-foreground hover:bg-background"
              }`}
            >
              <span className="truncate">{option.label}</span>
              <span className="flex shrink-0 items-center gap-2">
                {option.note ? (
                  <span
                    className={`text-xs font-normal ${
                      selected ? "text-soft" : "text-muted-foreground"
                    }`}
                  >
                    {option.note}
                  </span>
                ) : null}
                {selected ? <Check className="size-4 stroke-[2.75]" /> : null}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )

  if (mode === "modal") {
    return (
      <div className="fixed inset-0 z-40 flex items-end justify-center bg-foreground/50 p-2 sm:items-center sm:p-6">
        <div className="w-full max-w-md">{sheet}</div>
      </div>
    )
  }

  return sheet
}
