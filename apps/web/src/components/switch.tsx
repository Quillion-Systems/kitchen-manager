import { motion, useReducedMotion } from "motion/react"
import type { InputHTMLAttributes, ReactNode } from "react"
import { SPRING } from "./motion"

export type SwitchProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "checked" | "onChange" | "children"
> & {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  children?: ReactNode
}

export function Switch({
  checked,
  onCheckedChange,
  children,
  className,
  disabled,
  ...rest
}: SwitchProps) {
  const calm = useReducedMotion()
  return (
    <label
      className={`inline-flex items-center justify-between gap-4${
        disabled ? " cursor-not-allowed opacity-50" : " cursor-pointer"
      }${className ? ` ${className}` : ""}`}
    >
      {children ? (
        <span className="text-base font-semibold text-foreground">{children}</span>
      ) : null}
      <input
        type="checkbox"
        role="switch"
        aria-checked={checked}
        checked={checked}
        onChange={(e) => onCheckedChange(e.target.checked)}
        disabled={disabled}
        className="peer sr-only"
        {...rest}
      />
      <span
        aria-hidden="true"
        className={`relative h-8 w-[52px] shrink-0 rounded-full p-[3px] transition-colors peer-focus-visible:ring-3 peer-focus-visible:ring-accent ${
          checked ? "bg-primary" : "bg-border"
        }`}
      >
        <motion.span
          initial={false}
          animate={{ x: checked ? 20 : 0 }}
          transition={calm ? { duration: 0 } : SPRING}
          className={`block size-[26px] rounded-full shadow-sm transition-colors ${
            checked ? "bg-accent" : "bg-input-background"
          }`}
        />
      </span>
    </label>
  )
}
