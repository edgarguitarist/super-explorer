import { useState, useEffect, useRef } from 'react'

interface VideoThumbnailProps {
  firstFrame: string
  frames: string[]
  className?: string
  alt?: string
}

export function VideoThumbnail({ firstFrame, frames, className, alt }: VideoThumbnailProps) {
  const [frameIdx, setFrameIdx] = useState(0)
  const [hovering, setHovering] = useState(false)
  const timerRef = useRef<number | null>(null)

  function startAnimation() {
    setHovering(true)
    if (frames.length > 1) {
      timerRef.current = window.setInterval(() => {
        setFrameIdx((i) => (i + 1) % frames.length)
      }, 180) // ~5.5 fps
    }
  }

  function stopAnimation() {
    setHovering(false)
    setFrameIdx(0)
    if (timerRef.current !== null) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
  }

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) clearInterval(timerRef.current)
    }
  }, [])

  const src = hovering && frames.length > 0 ? frames[frameIdx] : firstFrame

  if (!firstFrame) return null

  return (
    <img
      src={src}
      alt={alt}
      draggable={false}
      className={className}
      onMouseEnter={startAnimation}
      onMouseLeave={stopAnimation}
    />
  )
}
