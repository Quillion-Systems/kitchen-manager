import { animate, motion, useMotionValue, useReducedMotion } from "motion/react"
import { type HTMLAttributes, type ReactNode, useEffect, useRef } from "react"

export type ToastAction = {
  label: string
  onPress: () => void
}

export type ToastProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  message: string
  // Leading glyph — the design uses a lime "✱" (Sparkles). Takes a ReactNode
  // so callers choose their own lucide icon or inline SVG.
  icon?: ReactNode
  action?: ToastAction
  // Closes by itself after this many ms. A bar under the message runs down with
  // it, and waits while the pointer or keyboard focus is on the toast.
  duration?: number
  onDismiss?: () => void
}

export function Toast({
  message,
  icon,
  action,
  duration,
  onDismiss,
  className,
  ...rest
}: ToastProps) {
  const left = useMotionValue(1)
  const calm = useReducedMotion()
  const dismiss = useRef(onDismiss)
  dismiss.current = onDismiss
  const clock = useRef<ReturnType<typeof animate> | null>(null)
  useEffect(() => {
    if (!duration) return
    const run = animate(left, [1, 0], {
      duration: duration / 1000,
      ease: "linear",
      onComplete: () => dismiss.current?.(),
    })
    clock.current = run
    return () => run.stop()
  }, [duration, left])
  const wait = () => clock.current?.pause()
  const go = () => clock.current?.play()

  return (
    <div
      role="status"
      aria-live="polite"
      data-layer
      onPointerEnter={wait}
      onPointerLeave={go}
      onFocus={wait}
      onBlur={go}
      className={`inline-flex flex-col gap-2 bg-foreground pl-5 text-background shadow-[0_16px_30px_-16px_rgba(19,36,26,0.6)] ${
        duration ? "rounded-3xl pt-2.5 pb-3" : "rounded-full py-2"
      } ${action ? "pr-2.5" : "pr-5"} ${className ?? ""}`}
      {...rest}
    >
      <div className="flex min-h-6 items-center gap-3">
        {icon ? (
          <span aria-hidden="true" className="font-extrabold text-accent">
            {icon}
          </span>
        ) : null}
        <span className="flex-1 text-sm">{message}</span>
        {action ? (
          <button
            type="button"
            onClick={action.onPress}
            className="h-10 shrink-0 rounded-full bg-primary px-4 text-sm font-bold text-accent outline-none transition-colors hover:bg-forest-700 focus-visible:ring-3 focus-visible:ring-accent"
          >
            {action.label}
          </button>
        ) : null}
      </div>
      {duration ? (
        <span
          aria-hidden="true"
          data-countdown
          className={`block h-1 overflow-hidden rounded-full bg-primary ${action ? "mr-2.5" : ""}`}
        >
          <motion.span
            className="block h-full origin-left rounded-full bg-accent"
            style={calm ? { opacity: left } : { scaleX: left }}
          />
        </span>
      ) : null}
    </div>
  )
}
