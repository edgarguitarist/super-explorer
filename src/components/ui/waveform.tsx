import * as React from "react"
import { cn } from "@/lib/utils"

export interface WaveformProps extends React.HTMLAttributes<HTMLDivElement> {
  data: number[]
  barWidth?: number
  barHeight?: number
  barGap?: number
  barRadius?: number
  barColor?: string
  fadeEdges?: boolean
  fadeWidth?: number
  height?: string | number
  onBarClick?: (index: number, value: number) => void
  progress?: number
  progressColor?: string
}

export function Waveform({
  data,
  barWidth = 3,
  barGap = 2,
  barRadius = 2,
  barColor,
  fadeEdges = true,
  fadeWidth = 24,
  height = 64,
  onBarClick,
  progress,
  progressColor,
  className,
  style,
  ...props
}: WaveformProps) {
  const containerRef = React.useRef<HTMLDivElement>(null)

  const heightPx = typeof height === "number" ? height : parseInt(height, 10) || 64

  return (
    <div
      ref={containerRef}
      className={cn("relative flex items-end overflow-hidden", className)}
      style={{ height: heightPx, ...style }}
      {...props}
    >
      {/* Fade edges */}
      {fadeEdges && (
        <>
          <div
            className="pointer-events-none absolute left-0 top-0 bottom-0 z-10"
            style={{
              width: fadeWidth,
              background: "linear-gradient(to right, var(--waveform-fade, currentColor), transparent)",
              opacity: 0.15,
            }}
          />
          <div
            className="pointer-events-none absolute right-0 top-0 bottom-0 z-10"
            style={{
              width: fadeWidth,
              background: "linear-gradient(to left, var(--waveform-fade, currentColor), transparent)",
              opacity: 0.15,
            }}
          />
        </>
      )}

      {/* Bars */}
      <div className="flex items-end w-full h-full" style={{ gap: barGap }}>
        {data.map((value, i) => {
          const barHeightPx = Math.max(2, Math.round(value * heightPx))
          const isPast = progress !== undefined && i / data.length <= progress
          const color = isPast
            ? (progressColor ?? barColor ?? "hsl(var(--primary))")
            : (barColor ?? "hsl(var(--primary) / 0.35)")

          return (
            <div
              key={i}
              onClick={() => onBarClick?.(i, value)}
              style={{
                width: barWidth,
                height: barHeightPx,
                backgroundColor: color,
                borderRadius: barRadius,
                flexShrink: 0,
                transition: "height 0.1s ease",
                cursor: onBarClick ? "pointer" : undefined,
              }}
            />
          )
        })}
      </div>
    </div>
  )
}

// Utility: genera datos de waveform a partir de un array de valores de audio
export function generateWaveformData(length = 60, seed = 42): number[] {
  // Genera una forma de onda pseudo-aleatoria pero visualmente agradable
  const result: number[] = []
  let v = 0.5
  for (let i = 0; i < length; i++) {
    v = Math.max(0.05, Math.min(1, v + (Math.sin(i * 0.4 + seed) * 0.3 + (Math.random() - 0.5) * 0.2)))
    result.push(v)
  }
  return result
}
