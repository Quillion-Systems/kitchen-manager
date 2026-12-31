import { X } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { type ReactNode, useEffect } from "react"
import { Button } from "./button"
import { IconButton } from "./icon-button"
import { ModalLayer, PANEL_ENTER, PANEL_EXIT } from "./motion"

export type DialogRadioOption = {
  value: string
  label: string
}

export type DialogProps = {
  open?: boolean
  title: string
  description?: ReactNode
  children?: ReactNode
  // Optional touch-friendly radio rows for tablet action modals (e.g. "Mark used up").
  radioOptions?: ReadonlyArray<DialogRadioOption>
  selectedRadio?: string
  onRadioChange?: (value: string) => void
  // null leaves the Cancel button out, for a notice with one way out.
  cancelLabel?: string | null
  onCancel?: () => void
  confirmLabel?: string
  onConfirm?: () => void
  confirmTone?: "primary" | "destructive"
  // "inline" renders the dialog card directly in layout; "modal" renders a backdrop.
  mode?: "inline" | "modal"
  // "pill" uses standard rounded-full footer buttons; "touch" uses 64px 2-col tablet tiles.
  footerLayout?: "pill" | "touch"
  onClose?: () => void
  className?: string
}

export function Dialog({
  open = true,
  title,
  description,
  children,
  radioOptions,
  selectedRadio,
  onRadioChange,
  cancelLabel = "Cancel",
  onCancel,
  confirmLabel = "Confirm",
  onConfirm,
  confirmTone = "destructive",
  mode = "inline",
  footerLayout = "pill",
  onClose,
  className,
}: DialogProps) {
  useEffect(() => {
    if (!open || mode !== "modal" || !onClose) return
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose?.()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open, mode, onClose])

  if (!open && mode === "inline") return null

  const card = (
    <div
      role="dialog"
      aria-modal={mode === "modal" || undefined}
      aria-label={title}
      className={`flex w-full flex-col gap-3.5 rounded-3xl bg-surface p-5 shadow-xl sm:p-6 ${className ?? ""}`}
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-xl font-extrabold leading-tight tracking-tight text-foreground">
          {title}
        </h3>
        {onClose ? (
          <IconButton
            variant="soft"
            size="sm"
            aria-label="Close dialog"
            onClick={onClose}
            className="shrink-0 bg-muted hover:bg-border"
          >
            <X />
          </IconButton>
        ) : null}
      </div>

      {description ? (
        <p className="text-sm leading-normal text-muted-foreground">{description}</p>
      ) : null}

      {radioOptions && radioOptions.length > 0 ? (
        <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
          <legend className="sr-only">{title}</legend>
          {radioOptions.map((opt) => {
            const active = opt.value === selectedRadio
            return (
              <label
                key={opt.value}
                className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border-[1.5px] px-4 text-left text-base font-semibold text-foreground transition-colors focus-within:ring-3 focus-within:ring-accent ${
                  active
                    ? "border-primary bg-input-background"
                    : "border-border bg-transparent hover:bg-background"
                }`}
              >
                <input
                  type="radio"
                  name={`dialog-radio-${title}`}
                  value={opt.value}
                  checked={active}
                  onChange={() => onRadioChange?.(opt.value)}
                  className="sr-only"
                />
                <span
                  aria-hidden="true"
                  className={`flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${
                    active ? "border-primary" : "border-input"
                  }`}
                >
                  <span
                    className={`size-2.5 rounded-full bg-primary transition-opacity ${
                      active ? "opacity-100" : "opacity-0"
                    }`}
                  />
                </span>
                <span>{opt.label}</span>
              </label>
            )
          })}
        </fieldset>
      ) : null}

      {children}

      {footerLayout === "touch" ? (
        <div className="mt-1 grid grid-cols-1 gap-2 min-[380px]:grid-cols-2">
          {cancelLabel === null ? null : (
            <button
              type="button"
              onClick={onCancel ?? onClose}
              className="h-14 rounded-[18px] border-[1.5px] border-input bg-transparent px-4 text-base font-semibold text-primary transition-colors hover:bg-background focus-visible:ring-3 focus-visible:ring-accent focus-visible:outline-none sm:h-16"
            >
              {cancelLabel}
            </button>
          )}
          <button
            type="button"
            onClick={onConfirm}
            className={`h-14 rounded-[18px] px-4 text-base font-bold transition-colors focus-visible:ring-3 focus-visible:ring-accent focus-visible:outline-none sm:h-16 ${
              confirmTone === "destructive"
                ? "bg-destructive text-destructive-foreground hover:bg-rust-700"
                : "bg-primary text-accent hover:bg-forest-900"
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      ) : (
        <div className="mt-1 flex flex-col-reverse gap-2 min-[400px]:flex-row min-[400px]:justify-end">
          {cancelLabel === null ? null : (
            <Button
              variant="white"
              size="md"
              onClick={onCancel ?? onClose}
              className="w-full border-input px-5 text-sm text-primary min-[400px]:w-auto"
            >
              {cancelLabel}
            </Button>
          )}
          <button
            type="button"
            onClick={onConfirm}
            className={`inline-flex h-12 w-full items-center justify-center rounded-full px-5 text-sm font-bold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-accent min-[400px]:w-auto ${
              confirmTone === "destructive"
                ? "bg-destructive text-destructive-foreground hover:bg-rust-700"
                : "bg-primary text-accent hover:bg-forest-900"
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      )}
    </div>
  )

  if (mode === "modal") {
    return (
      <AnimatePresence propagate>
        {open ? (
          <ModalLayer key="modal" onClose={onClose} className="items-center justify-center p-4">
            <Panel>{card}</Panel>
          </ModalLayer>
        ) : null}
      </AnimatePresence>
    )
  }

  return card
}

// Rises in; fades and scales away.
function Panel({ children }: { children: ReactNode }) {
  return (
    <motion.div
      {...PANEL_ENTER}
      exit={PANEL_EXIT}
      className="relative w-full max-w-md rounded-3xl bg-surface"
    >
      {children}
    </motion.div>
  )
}
