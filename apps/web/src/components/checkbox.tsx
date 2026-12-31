import { Check } from "lucide-react"
import { motion } from "motion/react"
import type { InputHTMLAttributes, ReactNode } from "react"
import { SPRING } from "./motion"

export type CheckboxProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "checked" | "onChange" | "children"
> & {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  children?: ReactNode
}

export function Checkbox({
  checked,
  onCheckedChange,
  children,
  className,
  disabled,
  ...rest
}: CheckboxProps) {
  const boxClasses = checked ? "bg-primary border-primary" : "bg-input-background border-input"
  return (
    <label
      className={`relative inline-flex items-center gap-3${disabled ? " cursor-not-allowed opacity-50" : " cursor-pointer"}${className ? ` ${className}` : ""}`}
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onCheckedChange(e.target.checked)}
        disabled={disabled}
        className="peer sr-only"
        {...rest}
      />
      <span
        aria-hidden="true"
        className={`grid size-6 shrink-0 place-items-center rounded-md border-[1.5px] transition-colors peer-focus-visible:ring-3 peer-focus-visible:ring-accent ${boxClasses}`}
      >
        <motion.span
          initial={false}
          animate={checked ? { scale: 1, opacity: 1 } : { scale: 0.4, opacity: 0 }}
          transition={SPRING}
        >
          <Check className="size-4 text-accent" strokeWidth={3} />
        </motion.span>
      </span>
      {children ? (
        <span className="min-w-0 text-sm font-medium text-foreground">{children}</span>
      ) : null}
    </label>
  )
}
