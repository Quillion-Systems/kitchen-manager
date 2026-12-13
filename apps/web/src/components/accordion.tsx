import { ChevronDown } from "lucide-react"
import { type ReactNode, useState } from "react"

export type AccordionItem = {
  id: string
  number?: string
  title: string
  meta?: string
  content: ReactNode
}

export type AccordionProps = {
  items: ReadonlyArray<AccordionItem>
  defaultOpenId?: string | null
  className?: string
}

export function Accordion({ items, defaultOpenId, className }: AccordionProps) {
  const [openId, setOpenId] = useState<string | null>(
    defaultOpenId !== undefined ? defaultOpenId : (items[0]?.id ?? null),
  )

  return (
    <div className={`flex w-full flex-col gap-2 ${className ?? ""}`}>
      {items.map((item, idx) => {
        const open = item.id === openId
        const num = item.number ?? String(idx + 1).padStart(2, "0")
        return (
          <div
            key={item.id}
            className={`overflow-hidden rounded-[18px] border-[1.5px] transition-colors ${
              open ? "border-primary bg-input-background" : "border-border bg-transparent"
            }`}
          >
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setOpenId(open ? null : item.id)}
              className="flex min-h-14 w-full items-center gap-3 px-4 text-left text-foreground outline-none focus-visible:ring-3 focus-visible:ring-accent"
            >
              <span
                className={`inline-flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums ${
                  open ? "bg-primary text-accent" : "bg-muted text-primary"
                }`}
              >
                {num}
              </span>
              <span className="min-w-0 flex-1 truncate text-base font-bold">{item.title}</span>
              {item.meta ? (
                <span className="shrink-0 text-xs tabular-nums text-forest-700">{item.meta}</span>
              ) : null}
              <ChevronDown
                className={`size-4 shrink-0 text-primary transition-transform duration-200 ${
                  open ? "rotate-180" : ""
                }`}
              />
            </button>
            {open ? (
              <div className="px-4 pb-4 text-sm leading-normal text-muted-foreground sm:pl-14">
                {item.content}
              </div>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}
