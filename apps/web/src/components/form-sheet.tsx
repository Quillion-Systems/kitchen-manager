import type { ReactNode } from "react"
import { Button } from "./button"
import { Sheet } from "./sheet"

// A form over the page: a sheet from the bottom on phones, a centred dialog on
// larger screens. The fields scroll and the button stays in reach, also above
// the keyboard.
export type FormSheetProps = {
  title: string
  description?: ReactNode
  submitLabel: string
  onSubmit: () => void
  onClose: () => void
  children: ReactNode
}

export function FormSheet({
  title,
  description,
  submitLabel,
  onSubmit,
  onClose,
  children,
}: FormSheetProps) {
  return (
    <Sheet open title={title} description={description} onClose={onClose}>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          onSubmit()
        }}
        className="flex min-h-0 flex-col gap-4"
      >
        <div
          data-scroll
          className="-mx-5 -my-1 flex min-h-0 touch-pan-y flex-col gap-4 overflow-y-auto overscroll-contain px-5 py-1"
        >
          {children}
        </div>
        <Button type="submit" className="shrink-0">
          {submitLabel}
        </Button>
      </form>
    </Sheet>
  )
}
