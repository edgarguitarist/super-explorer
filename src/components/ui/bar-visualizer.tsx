import * as React from "react"
import { cn } from "@/lib/utils"

export type AgentState = "connecting" | "initializing" | "listening" | "speaking" | "thinking" | "idle"

export interface BarVisualizerProps extends React.HTMLAttributes<HTMLDivElement> {
  state?: AgentState
  barCount?: number
  mediaStream?: MediaStream | null
  minHeight?: number
  maxHeight?: number
  demo?: boolean
  centerAlign?: boolean
}

export function BarVisualizer({
  state = "idle",
  barCount = 15,
  minHeight = 20,
  maxHeight = 100,
  demo = false,
  centerAlign = false,
  className,
  ...props
}: BarVisualizerProps) {
  const [heights, setHeights] = React.useState<number[]>(() =>
    Array.from({ length: barCount }, () => minHeight)
  )

  const animFrameRef = React.useRef<number | null>(null)
  const timeRef = React.useRef(0)

  React.useEffect(() => {
    if (!demo && state !== "speaking" && state !== "listening") {
      // Idle state: all bars at minimum
      setHeights(Array.from({ length: barCount }, () => minHeight))
      return
    }

    const speedByState: Record<AgentState, number> = {
      speaking: 0.08,
      listening: 0.04,
      thinking: 0.02,
      connecting: 0.015,
      initializing: 0.015,
      idle: 0,
    }
    const amplitude = state === "speaking" ? 1 : 0.5
    const speed = speedByState[state] ?? 0.04

    function animate() {
      timeRef.current += speed
      const t = timeRef.current
      const newHeights = Array.from({ length: barCount }, (_, i) => {
        const phase = (i / barCount) * Math.PI * 2
        const wave1 = Math.sin(t + phase) * 0.5 + 0.5
        const wave2 = Math.sin(t * 1.7 + phase * 1.3) * 0.3 + 0.3
        const raw = (wave1 * 0.6 + wave2 * 0.4) * amplitude
        return minHeight + raw * (maxHeight - minHeight)
      })
      setHeights(newHeights)
      animFrameRef.current = requestAnimationFrame(animate)
    }

    animFrameRef.current = requestAnimationFrame(animate)
    return () => {
      if (animFrameRef.current !== null) cancelAnimationFrame(animFrameRef.current)
    }
  }, [state, demo, barCount, minHeight, maxHeight])

  const barColor = {
    speaking: "hsl(var(--primary))",
    listening: "hsl(var(--primary) / 0.7)",
    thinking: "hsl(var(--muted-foreground))",
    connecting: "hsl(var(--muted-foreground) / 0.5)",
    initializing: "hsl(var(--muted-foreground) / 0.5)",
    idle: "hsl(var(--muted-foreground) / 0.3)",
  }[state] ?? "hsl(var(--primary))"

  return (
    <div
      className={cn(
        "flex w-full overflow-hidden",
        centerAlign ? "items-center" : "items-end",
        className
      )}
      style={{ gap: 3 }}
      {...props}
    >
      {heights.map((h, i) => (
        <div
          key={i}
          style={{
            flex: 1,
            height: `${h}%`,
            backgroundColor: barColor,
            borderRadius: 2,
            transition: "height 0.08s ease",
          }}
        />
      ))}
    </div>
  )
}
