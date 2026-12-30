import { X } from "lucide-react"
import { type ReactNode, useEffect, useId, useRef } from "react"
import { IconButton } from "./icon-button"

// A form or picker over the page: a sheet from the bottom edge on phones, a
// centred dialog on larger screens. Use Dialog for a yes/no question; this one
// leaves the buttons to its children. Built on <dialog>, which keeps focus
// inside, closes on Escape and gives focus back on closing.
export type SheetProps = {
  open: boolean
  title: string
  // A quieter line under the title.
  description?: string
  onClose: () => void
  children: ReactNode
}

export function Sheet({ open, title, description, onClose, children }: SheetProps) {
  const ref = useRef<HTMLDialogElement | null>(null)
  const id = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
      // Not a field: on a phone that would bring the keyboard up over the sheet.
      dialog.focus()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  // A press on the dialog itself, not on what's in it, is on the backdrop.
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    const onPointerDown = (event: MouseEvent) => {
      if (event.target === dialog) onClose()
    }
    dialog.addEventListener("mousedown", onPointerDown)
    return () => dialog.removeEventListener("mousedown", onPointerDown)
  }, [onClose])

  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      aria-labelledby={id}
      onClose={() => {
        if (open) onClose()
      }}
      className="mx-auto mt-auto mb-0 max-h-[92dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-3xl bg-surface text-foreground shadow-xl outline-none backdrop:bg-foreground/55 md:my-auto md:rounded-3xl"
    >
      {open ? (
        <div className="flex flex-col gap-4 px-5 pt-3 pb-6 md:pt-5">
          <span
            aria-hidden="true"
            className="mx-auto h-1.5 w-10 shrink-0 rounded-full bg-input md:hidden"
          />
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 id={id} className="text-xl leading-tight font-extrabold tracking-tight">
                {title}
              </h2>
              {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
            </div>
            <IconButton
              variant="soft"
              aria-label="Close"
              onClick={onClose}
              className="size-11! shrink-0"
            >
              <X />
            </IconButton>
          </div>
          {children}
        </div>
      ) : null}
    </dialog>
  )
}
