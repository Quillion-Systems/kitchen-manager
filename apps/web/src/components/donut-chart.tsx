export type DonutSliceTone = "primary" | "sage" | "accent" | "soft"

export type DonutChartSlice = {
  id: string
  label: string
  value: number
  tone?: DonutSliceTone
}

export type DonutChartProps = {
  eyebrow?: string
  centerValue: string
  centerCaption: string
  slices: ReadonlyArray<DonutChartSlice>
  className?: string
}

const TONE_TOKEN: Record<DonutSliceTone, { cssVar: string; swatchClass: string }> = {
  primary: { cssVar: "var(--color-primary)", swatchClass: "bg-primary" },
  sage: { cssVar: "var(--color-forest-400)", swatchClass: "bg-forest-400" },
  accent: { cssVar: "var(--color-accent)", swatchClass: "bg-accent" },
  soft: { cssVar: "var(--color-soft)", swatchClass: "bg-soft" },
}

const DEFAULT_TONES: ReadonlyArray<DonutSliceTone> = ["primary", "sage", "accent", "soft"]

export function DonutChart({
  eyebrow = "Donut · Pantry by location",
  centerValue,
  centerCaption,
  slices,
  className,
}: DonutChartProps) {
  const total = Math.max(
    1,
    slices.reduce((sum, slice) => sum + Math.max(0, slice.value), 0),
  )

  let cursor = 0
  const gradientStops = slices
    .map((slice, idx) => {
      const tone: DonutSliceTone =
        slice.tone ?? DEFAULT_TONES[idx % DEFAULT_TONES.length] ?? "primary"
      const pct = (Math.max(0, slice.value) / total) * 100
      const start = cursor
      const end = cursor + pct
      cursor = end
      return `${TONE_TOKEN[tone].cssVar} ${start.toFixed(1)}% ${end.toFixed(1)}%`
    })
    .join(", ")

  return (
    <div
      className={`flex w-full flex-col gap-4 rounded-3xl border border-border bg-surface p-5 sm:p-7 ${className ?? ""}`}
    >
      {eyebrow ? (
        <div className="text-xs uppercase tracking-[0.06em] text-forest-700">{eyebrow}</div>
      ) : null}

      <div className="flex justify-center py-2">
        <div
          role="img"
          aria-label={`${eyebrow}: ${centerValue} ${centerCaption}`}
          style={{ background: `conic-gradient(${gradientStops})` }}
          className="flex size-44 items-center justify-center rounded-full"
        >
          <div className="flex size-28 flex-col items-center justify-center gap-0.5 rounded-full bg-surface text-center">
            <span className="text-lg font-extrabold tabular-nums text-foreground">
              {centerValue}
            </span>
            <span className="text-xs text-forest-700">{centerCaption}</span>
          </div>
        </div>
      </div>

      <ul className="flex flex-col gap-2.5">
        {slices.map((slice, idx) => {
          const tone: DonutSliceTone =
            slice.tone ?? DEFAULT_TONES[idx % DEFAULT_TONES.length] ?? "primary"
          const pct = Math.round((Math.max(0, slice.value) / total) * 100)
          return (
            <li key={slice.id} className="flex items-center gap-2.5 text-sm">
              <span
                aria-hidden="true"
                className={`size-3 shrink-0 rounded-xs ${TONE_TOKEN[tone].swatchClass}`}
              />
              <span className="min-w-0 flex-1 truncate text-foreground">{slice.label}</span>
              <span className="font-semibold tabular-nums text-foreground">{pct}%</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
