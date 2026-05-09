import { useEffect, useRef } from 'react'
import Artplayer from 'artplayer'

interface VideoPlayerProps {
  src: string
  className?: string
}

export function VideoPlayer({ src, className = '' }: VideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const artRef = useRef<Artplayer | null>(null)

  useEffect(() => {
    if (!containerRef.current) return

    artRef.current = new Artplayer({
      container: containerRef.current,
      url: src,
      theme: 'hsl(215 90% 62%)',
      volume: 0.8,
      autoplay: false,
      pip: true,
      setting: true,
      playbackRate: true,
      aspectRatio: false,
      fullscreen: true,
      fullscreenWeb: false,
      mutex: true,
      hotkey: true,
      fastForward: false,
      gesture: false,
      autoPlayback: false,
      autoOrientation: false,
      moreVideoAttr: {
        preload: 'metadata',
      },
    })

    return () => {
      artRef.current?.destroy(false)
      artRef.current = null
    }
  }, [src])

  return (
    <div
      ref={containerRef}
      className={`w-full h-full min-h-[180px] ${className}`}
    />
  )
}
