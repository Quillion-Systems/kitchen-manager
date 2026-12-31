import { ChevronDown } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { type ReactNode, useState } from "react"
import { ENTER, EXIT } from "./motion"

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
  // Pass both to control which one is open.
  openId?: string | null
  onOpenChange?: (id: string | null) => void
  // False for sections that aren't steps.
  numbered?: boolean
  className?: string
}

export function Accordion({
  items,
  defaultOpenId,
  openId: controlled,
  onOpenChange,
  numbered = true,
  className,
}: AccordionProps) {
  const [own, setOwn] = useState<string | null>(
    defaultOpenId !== undefined ? defaultOpenId : (items[0]?.id ?? null),
  )
  const openId = controlled === undefined ? own : controlled
  const setOpenId = (id: string | null) => {
    setOwn(id)
    onOpenChange?.(id)
  }

  return (
    <div className={`flex w-full flex-col gap-2 ${className ?? ""}`}>
      {items.map((item, idx) => {
        const open = item.id === openId
        const num = item.number ?? String(idx + 1).padStart(2, "0")
        return (
          <div
            key={item.id}
            className={`rounded-[18px] border-[1.5px] transition-colors ${
              open ? "border-primary bg-input-background" : "border-border bg-transparent"
            }`}
          >
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setOpenId(open ? null : item.id)}
              className="flex min-h-14 w-full items-center gap-3 px-4 rounded-[17px] text-left text-foreground outline-none focus-visible:ring-3 focus-visible:ring-accent"
            >
              {numbered ? (
                <span
                  className={`inline-flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums ${
                    open ? "bg-primary text-accent" : "bg-muted text-primary"
                  }`}
                >
                  {num}
                </span>
              ) : null}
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
            <AnimatePresence initial={false}>
              {open ? (
                // Clipped only while it moves, so a dropdown inside can hang below.
                <motion.div
                  key="content"
                  initial={{ height: 0, opacity: 0, overflow: "hidden" }}
                  animate={{ height: "auto", opacity: 1, transitionEnd: { overflow: "visible" } }}
                  exit={{ height: 0, opacity: 0, overflow: "hidden", transition: EXIT }}
                  transition={ENTER}
                >
                  <div
                    className={`px-4 pt-1 pb-4 text-sm leading-normal text-muted-foreground ${numbered ? "sm:pl-14" : ""}`}
                  >
                    {item.content}
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
        )
      })}
    </div>
  )
}
