import type { ReactNode } from "react"

// A numbered, ordered list of instructions: a filled number badge beside each
// step's text. Used for recipe methods; fits any "do this, then this" content.
export type StepListItem = {
  id: string
  content: ReactNode
}

export type StepListProps = {
  steps: StepListItem[]
  className?: string
}

export function StepList({ steps, className }: StepListProps) {
  return (
    <ol className={`flex flex-col gap-4 ${className ?? ""}`}>
      {steps.map((step, index) => (
        <li key={step.id} className="flex gap-3">
          <span
            aria-hidden="true"
            className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold text-accent"
          >
            {index + 1}
          </span>
          <div className="min-w-0 pt-1 text-[15px] leading-relaxed text-foreground">
            {step.content}
          </div>
        </li>
      ))}
    </ol>
  )
}
