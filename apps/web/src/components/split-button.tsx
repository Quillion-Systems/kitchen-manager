import { Check, ChevronDown, Download } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { Button } from "./button"
import { IconButton } from "./icon-button"

export type SplitButtonProps = {
  formats?: ReadonlyArray<string>
  defaultFormat?: string
  actionPrefix?: string
  onExport?: (format: string) => void
  className?: string
}

export function SplitButton({
  formats = ["CSV", "Markdown", "PDF"],
  defaultFormat = "CSV",
  actionPrefix = "Export",
  onExport,
  className,
}: SplitButtonProps) {
  const [selectedFormat, setSelectedFormat] = useState(defaultFormat)
  const [menuOpen, setMenuOpen] = useState(false)
  const [state, setState] = useState<"idle" | "loading" | "done">("idle")
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menuOpen) return
    function onPointerDown(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setMenuOpen(false)
      }
    }
    window.addEventListener("mousedown", onPointerDown)
    return () => window.removeEventListener("mousedown", onPointerDown)
  }, [menuOpen])

  function runExport() {
    if (state !== "idle") return
    setMenuOpen(false)
    setState("loading")
    onExport?.(selectedFormat)
    window.setTimeout(() => setState("done"), 900)
    window.setTimeout(() => setState("idle"), 2500)
  }

  return (
    <div
      ref={containerRef}
      className={`relative inline-flex items-center gap-0.5 ${className ?? ""}`}
    >
      <button
        type="button"
        onClick={runExport}
        disabled={state === "loading"}
        className={`inline-flex h-12 items-center gap-2 rounded-l-full pr-4 pl-5 text-sm font-bold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-accent ${
          state === "done"
            ? "bg-accent text-accent-foreground"
            : "bg-primary text-accent hover:bg-forest-900"
        }`}
      >
        {state === "loading" ? (
          <>
            <span className="size-4 animate-spin rounded-full border-2 border-forest-700 border-t-accent" />
            <span>Preparing…</span>
          </>
        ) : state === "done" ? (
          <>
            <Check className="size-4 stroke-[2.75]" />
            <span>Downloaded</span>
          </>
        ) : (
          <span>
            {actionPrefix} {selectedFormat}
          </span>
        )}
      </button>

      <button
        type="button"
        aria-label="Choose export format"
        aria-expanded={menuOpen}
        aria-haspopup="menu"
        onClick={() => setMenuOpen((prev) => !prev)}
        className="inline-flex h-12 w-11 items-center justify-center rounded-r-full bg-primary text-accent transition-colors outline-none hover:bg-forest-900 focus-visible:ring-3 focus-visible:ring-accent"
      >
        <ChevronDown className={`size-4 transition-transform ${menuOpen ? "rotate-180" : ""}`} />
      </button>

      {menuOpen ? (
        <div
          role="menu"
          className="absolute top-14 left-0 z-20 flex w-48 flex-col gap-0.5 rounded-[20px] border border-border bg-input-background p-1.5 shadow-xl"
        >
          {formats.map((format) => {
            const active = format === selectedFormat
            return (
              <button
                key={format}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => {
                  setSelectedFormat(format)
                  setMenuOpen(false)
                }}
                className="flex h-11 items-center justify-between rounded-[14px] px-3 text-left text-sm text-foreground transition-colors hover:bg-background focus-visible:bg-background focus-visible:outline-none"
              >
                <span className={active ? "font-bold" : "font-normal"}>{format}</span>
                {active ? <Check className="size-4 stroke-[2.75] text-success" /> : null}
              </button>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}

export function ExportActionsShowcase() {
  return (
    <div className="flex w-full flex-col items-start gap-4 rounded-3xl border border-border bg-surface p-5 sm:p-7">
      <div className="text-xs uppercase tracking-[0.06em] text-forest-700">
        Cookbook & pantry backup
      </div>
      <SplitButton />
      <Button variant="secondary" size="md" className="text-sm">
        <Download className="size-4" />
        Print weekly shopping list
      </Button>
      <div className="flex flex-wrap items-center gap-2.5">
        <IconButton variant="soft" size="md" aria-label="Export pantry CSV">
          <Download />
        </IconButton>
        <button
          type="button"
          className="inline-flex h-10 items-center gap-1.5 rounded-full px-2 text-sm font-semibold text-primary underline underline-offset-4 hover:text-forest-900 focus-visible:ring-3 focus-visible:ring-accent focus-visible:outline-none"
        >
          <Download className="size-4" />
          Export pantry CSV
        </button>
      </div>
      <span className="text-2xs uppercase tracking-[0.06em] text-forest-700">
        Split button · outline · icon-only · text link
      </span>
    </div>
  )
}
