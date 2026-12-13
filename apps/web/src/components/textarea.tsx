import { cva, type VariantProps } from "class-variance-authority"
import { type ReactNode, type TextareaHTMLAttributes, useId } from "react"

const textareaVariants = cva(
  "min-h-24 w-full resize-y rounded-2xl border-[1.5px] bg-input-background px-4 py-3.5 font-sans text-base leading-normal text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:ring-3 disabled:cursor-not-allowed disabled:border-border disabled:bg-muted disabled:text-muted-foreground",
  {
    variants: {
      invalid: {
        false: "border-input focus:border-primary focus:ring-accent",
        true: "border-destructive focus:border-destructive focus:ring-destructive",
      },
    },
    defaultVariants: {
      invalid: false,
    },
  },
)

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> &
  VariantProps<typeof textareaVariants>

export function Textarea({ invalid, className, ...rest }: TextareaProps) {
  const base = textareaVariants({ invalid })
  const merged = className ? `${base} ${className}` : base
  return <textarea className={merged} {...rest} />
}

export type TextareaFieldProps = Omit<TextareaProps, "id"> & {
  id?: string
  label: ReactNode
  hint?: ReactNode
  error?: ReactNode
}

export function TextareaField({
  label,
  hint,
  error,
  id: idProp,
  disabled,
  ...textareaProps
}: TextareaFieldProps) {
  const autoId = useId()
  const id = idProp ?? autoId
  const errorId = `${id}-err`
  const hintId = `${id}-hint`
  const describedBy = error ? errorId : hint ? hintId : undefined
  const invalid = !!error

  return (
    <div className="flex w-full flex-col gap-2">
      <label
        htmlFor={id}
        className={`font-sans text-sm font-semibold ${
          disabled ? "text-muted-foreground" : "text-foreground"
        }`}
      >
        {label}
      </label>
      <Textarea
        id={id}
        disabled={disabled}
        invalid={invalid}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        {...textareaProps}
      />
      {error ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
