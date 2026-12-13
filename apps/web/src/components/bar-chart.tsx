import { useState } from "react"
import { SegmentedControl } from "./segmented-control"

export type BarChartDatum = {
  label: string
  value: number
  closedLabel?: string
}

export type BarChartSeries = {
  key: string
  label: string
  unitCaption: string
  data: ReadonlyArray<BarChartDatum>
}

export type BarChartProps = {
  eyebrow?: string
  series: ReadonlyArray<BarChartSeries>
  defaultSeriesKey?: string
  className?: string
}

export function BarChart({
  eyebrow = "Bar chart · Kitchen activity",
  series,
  defaultSeriesKey,
  className,
}: BarChartProps) {
  const [activeKey, setActiveKey] = useState(defaultSeriesKey ?? series[0]?.key ?? "")
  const activeSeries = series.find((s) => s.key === activeKey) ?? series[0]
  if (!activeSeries) return null

  const total = activeSeries.data.reduce((sum, item) => sum + item.value, 0)
  const maxVal = Math.max(1, ...activeSeries.data.map((item) => item.value))

  return (
    <div
      className={`flex w-full flex-col gap-4 rounded-3xl border border-border bg-surface p-5 sm:p-7 ${className ?? ""}`}
    >
      {eyebrow ? (
        <div className="text-xs uppercase tracking-[0.06em] text-forest-700">{eyebrow}</div>
      ) : null}

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <span className="text-3xl font-extrabold tracking-tight tabular-nums text-foreground">
            {total.toLocaleString()}
          </span>
          <span className="text-xs text-forest-700">{activeSeries.unitCaption}</span>
        </div>

        {series.length > 1 ? (
          <SegmentedControl
            value={activeSeries.key}
            onValueChange={setActiveKey}
            options={series.map((s) => ({ value: s.key, label: s.label }))}
          />
        ) : null}
      </div>

      <div className="relative h-56 border-b-[1.5px] border-input sm:h-60">
        <span
          aria-hidden="true"
          className="absolute inset-x-0 top-1/3 border-t border-dashed border-border"
        />
        <span
          aria-hidden="true"
          className="absolute inset-x-0 top-2/3 border-t border-dashed border-border"
        />

        <div className="absolute inset-0 grid grid-cols-7 items-end gap-1.5 sm:gap-2.5">
          {activeSeries.data.map((bar) => {
            const isPeak = bar.value > 0 && bar.value === maxVal
            const heightPct = bar.value > 0 ? Math.round((bar.value / maxVal) * 82) : 0
            return (
              <div
                key={bar.label}
                className="flex h-full flex-col items-center justify-end gap-1.5"
              >
                <span className="truncate text-2xs tabular-nums text-muted-foreground sm:text-xs">
                  {bar.value > 0 ? (
                    bar.value
                  ) : (
                    <>
                      <span className="sm:hidden">—</span>
                      <span className="hidden sm:inline">{bar.closedLabel ?? "0"}</span>
                    </>
                  )}
                </span>
                <div
                  style={{ height: `${heightPct}%` }}
                  className={`w-full max-w-14 rounded-t-[10px] rounded-b transition-[height] duration-300 ${
                    isPeak ? "bg-accent" : "bg-primary"
                  }`}
                />
              </div>
            )
          })}
        </div>
      </div>

      <div className="-mt-2 grid grid-cols-7 gap-1.5 sm:gap-2.5">
        {activeSeries.data.map((bar) => (
          <span key={bar.label} className="text-center text-xs tabular-nums text-forest-700">
            {bar.label}
          </span>
        ))}
      </div>
    </div>
  )
}
