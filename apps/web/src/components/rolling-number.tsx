import { motion, useReducedMotion } from "motion/react"
import { useEffect, useRef, useState } from "react"
import { ENTER, FADE, SPRING } from "./motion"

// Text with a number in it ("350 g", "Dec 28", "1.2 kg"). When it changes, each
// digit that's different rolls to its new value; the others stay put. Digits are
// matched by place, so 300 to 350 only rolls the tens. Only for a quantity being
// edited in a modal (see QuantityField). Everywhere else numbers just change.

type Part = { key: string; text: string; digit?: number }

function split(text: string): Part[] {
  const parts: Part[] = []
  text.split(/(\d+)/).forEach((chunk, i, all) => {
    if (!chunk) return
    if (i % 2 === 0) {
      parts.push({ key: `t${i}-${chunk}`, text: chunk })
      return
    }
    // Decimals count from the point, whole numbers from their last digit.
    const decimal = i > 1 && all[i - 1] === "."
    ;[...chunk].forEach((c, j) => {
      parts.push({ key: `d${i}-${decimal ? j : j - chunk.length}`, text: c, digit: Number(c) })
    })
  })
  return parts
}

export function RollingNumber({ children, className }: { children: string; className?: string }) {
  const first = useRef(true)
  useEffect(() => {
    first.current = false
  }, [])
  const calm = useReducedMotion()
  return (
    <span
      className={`relative inline-flex items-baseline whitespace-pre tabular-nums ${className ?? ""}`}
    >
      <span className="sr-only">{children}</span>
      {split(children).map((part) =>
        part.digit === undefined || calm ? (
          <motion.span
            key={calm ? `${part.key}-${part.text}` : part.key}
            aria-hidden="true"
            initial={first.current ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={calm ? FADE : ENTER}
          >
            {part.text}
          </motion.span>
        ) : (
          <Digit key={part.key} value={part.digit} still={first.current} />
        ),
      )}
    </span>
  )
}

const ALL = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]

function Digit({ value, still }: { value: number; still: boolean }) {
  // A digit that has never changed is plain text; the reel only exists once it rolls.
  const [start] = useState(value)
  const [rolled, setRolled] = useState(false)
  if (value !== start && !rolled) setRolled(true)
  return (
    <motion.span
      aria-hidden="true"
      data-digit={value}
      className="relative inline-block"
      style={{ clipPath: "inset(0 -1px)" }}
      initial={still ? false : { opacity: 0, y: "0.4em" }}
      animate={{ opacity: 1, y: 0 }}
      transition={ENTER}
    >
      <span className={rolled ? "invisible" : undefined}>{value}</span>
      {rolled ? (
        <motion.span
          className="absolute inset-x-0 top-0 flex h-[1000%] flex-col"
          initial={{ y: `${start * -10}%` }}
          animate={{ y: `${value * -10}%` }}
          transition={SPRING}
        >
          {ALL.map((n) => (
            <span key={n} className="flex-1">
              {n}
            </span>
          ))}
        </motion.span>
      ) : null}
    </motion.span>
  )
}
