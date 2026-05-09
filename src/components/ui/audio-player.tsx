"use client"

import * as React from "react"
import * as SliderPrimitive from "@radix-ui/react-slider"
import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu"
import { Pause, Play } from "lucide-react"
import { cn } from "@/lib/utils"

// ─── Types ───────────────────────────────────────────────────────────────────

export interface AudioPlayerItem {
  id: string
  src: string
  label?: string
}

interface AudioPlayerContextValue {
  activeItem: AudioPlayerItem | null
  isPlaying: boolean
  currentTime: number
  duration: number
  playbackRate: number
  play: (item?: AudioPlayerItem) => void
  pause: () => void
  seek: (time: number) => void
  setPlaybackRate: (rate: number) => void
  audioRef: React.RefObject<HTMLAudioElement>
}

const AudioPlayerContext = React.createContext<AudioPlayerContextValue | null>(null)

export function useAudioPlayer() {
  const ctx = React.useContext(AudioPlayerContext)
  if (!ctx) throw new Error("useAudioPlayer must be used inside AudioPlayerProvider")
  return ctx
}

// ─── Provider ────────────────────────────────────────────────────────────────

interface AudioPlayerProviderProps {
  children: React.ReactNode
  item?: AudioPlayerItem
}

export function AudioPlayerProvider({ children, item }: AudioPlayerProviderProps) {
  const audioRef = React.useRef<HTMLAudioElement>(null)
  const [activeItem, setActiveItem] = React.useState<AudioPlayerItem | null>(item ?? null)
  const [isPlaying, setIsPlaying] = React.useState(false)
  const [currentTime, setCurrentTime] = React.useState(0)
  const [duration, setDuration] = React.useState(0)
  const [playbackRate, setPlaybackRateState] = React.useState(1)

  React.useEffect(() => {
    if (item) setActiveItem(item)
  }, [item?.src])

  React.useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    const onTimeUpdate = () => setCurrentTime(audio.currentTime)
    const onDurationChange = () => setDuration(audio.duration || 0)
    const onEnded = () => setIsPlaying(false)
    const onPlay = () => setIsPlaying(true)
    const onPause = () => setIsPlaying(false)
    audio.addEventListener("timeupdate", onTimeUpdate)
    audio.addEventListener("durationchange", onDurationChange)
    audio.addEventListener("loadedmetadata", onDurationChange)
    audio.addEventListener("ended", onEnded)
    audio.addEventListener("play", onPlay)
    audio.addEventListener("pause", onPause)
    return () => {
      audio.removeEventListener("timeupdate", onTimeUpdate)
      audio.removeEventListener("durationchange", onDurationChange)
      audio.removeEventListener("loadedmetadata", onDurationChange)
      audio.removeEventListener("ended", onEnded)
      audio.removeEventListener("play", onPlay)
      audio.removeEventListener("pause", onPause)
    }
  }, [])

  function play(newItem?: AudioPlayerItem) {
    if (newItem) setActiveItem(newItem)
    audioRef.current?.play()
  }

  function pause() {
    audioRef.current?.pause()
  }

  function seek(time: number) {
    if (audioRef.current) {
      audioRef.current.currentTime = time
      setCurrentTime(time)
    }
  }

  function setPlaybackRate(rate: number) {
    setPlaybackRateState(rate)
    if (audioRef.current) audioRef.current.playbackRate = rate
  }

  return (
    <AudioPlayerContext.Provider
      value={{ activeItem, isPlaying, currentTime, duration, playbackRate, play, pause, seek, setPlaybackRate, audioRef }}
    >
      {children}
      <audio
        ref={audioRef}
        src={activeItem?.src}
        preload="metadata"
        style={{ display: "none" }}
        onLoadedMetadata={(e) => setDuration((e.target as HTMLAudioElement).duration || 0)}
      />
    </AudioPlayerContext.Provider>
  )
}

// ─── Button ──────────────────────────────────────────────────────────────────

interface AudioPlayerButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  item?: AudioPlayerItem
}

export function AudioPlayerButton({ item, className, ...props }: AudioPlayerButtonProps) {
  const { isPlaying, play, pause } = useAudioPlayer()

  function toggle() {
    if (isPlaying) pause()
    else play(item)
  }

  return (
    <button
      onClick={toggle}
      className={cn(
        "flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
        "bg-primary text-primary-foreground shadow transition-all",
        "hover:scale-105 hover:brightness-110 active:scale-95",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className
      )}
      {...props}
    >
      {isPlaying
        ? <Pause size={16} className="fill-current" />
        : <Play size={16} className="fill-current translate-x-px" />
      }
    </button>
  )
}

// ─── Progress ────────────────────────────────────────────────────────────────

interface AudioPlayerProgressProps {
  className?: string
}

export function AudioPlayerProgress({ className }: AudioPlayerProgressProps) {
  const { currentTime, duration, seek } = useAudioPlayer()
  const pct = duration > 0 ? (currentTime / duration) * 100 : 0

  return (
    <SliderPrimitive.Root
      className={cn("relative flex w-full touch-none select-none items-center", className)}
      value={[pct]}
      min={0}
      max={100}
      step={0.1}
      onValueChange={([v]) => seek((v / 100) * duration)}
    >
      <SliderPrimitive.Track className="relative h-1.5 w-full grow overflow-hidden rounded-full bg-primary/20">
        <SliderPrimitive.Range className="absolute h-full bg-primary rounded-full" />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb
        className={cn(
          "block h-4 w-4 rounded-full border-2 border-primary bg-background shadow",
          "ring-offset-background transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
          "disabled:pointer-events-none disabled:opacity-50"
        )}
      />
    </SliderPrimitive.Root>
  )
}

// ─── Time ────────────────────────────────────────────────────────────────────

function formatTime(secs: number): string {
  if (!isFinite(secs) || isNaN(secs)) return "--:--"
  const m = Math.floor(secs / 60)
  const s = Math.floor(secs % 60)
  return `${m}:${String(s).padStart(2, "0")}`
}

export function AudioPlayerTime({ className }: { className?: string }) {
  const { currentTime } = useAudioPlayer()
  return (
    <span className={cn("text-sm tabular-nums text-muted-foreground", className)}>
      {formatTime(currentTime)}
    </span>
  )
}

export function AudioPlayerDuration({ className }: { className?: string }) {
  const { duration } = useAudioPlayer()
  return (
    <span className={cn("text-sm tabular-nums text-muted-foreground", className)}>
      {formatTime(duration)}
    </span>
  )
}

// ─── Speed ───────────────────────────────────────────────────────────────────

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2]

export function AudioPlayerSpeed({ className }: { className?: string }) {
  const { playbackRate, setPlaybackRate } = useAudioPlayer()

  return (
    <DropdownMenuPrimitive.Root>
      <DropdownMenuPrimitive.Trigger asChild>
        <button
          className={cn(
            "rounded px-2 py-1 text-xs font-medium tabular-nums",
            "text-muted-foreground hover:text-foreground hover:bg-muted",
            "transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            className
          )}
        >
          {playbackRate}x
        </button>
      </DropdownMenuPrimitive.Trigger>
      <DropdownMenuPrimitive.Portal>
        <DropdownMenuPrimitive.Content
          className={cn(
            "z-50 min-w-[6rem] overflow-hidden rounded-md border",
            "bg-popover text-popover-foreground shadow-md",
            "data-[state=open]:animate-in data-[state=closed]:animate-out",
            "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
            "data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95"
          )}
          sideOffset={4}
        >
          {SPEEDS.map((s) => (
            <DropdownMenuPrimitive.Item
              key={s}
              onSelect={() => setPlaybackRate(s)}
              className={cn(
                "relative flex cursor-pointer select-none items-center px-3 py-1.5 text-sm outline-none",
                "hover:bg-accent hover:text-accent-foreground",
                s === playbackRate && "font-semibold text-primary"
              )}
            >
              {s}x
            </DropdownMenuPrimitive.Item>
          ))}
        </DropdownMenuPrimitive.Content>
      </DropdownMenuPrimitive.Portal>
    </DropdownMenuPrimitive.Root>
  )
}
