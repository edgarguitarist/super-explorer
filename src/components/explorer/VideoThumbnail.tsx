import { useEffect, useRef, useState } from 'react'

interface VideoThumbnailProps {
  firstFrame: string
  frames: string[]
  animDuration: number // ms por ciclo completo
  alt?: string
  className?: string
}

export function VideoThumbnail({ firstFrame, frames, animDuration, alt, className }: VideoThumbnailProps) {
  const [idx, setIdx] = useState(0)
  const timerRef = useRef<number | null>(null)

  function startAnim() {
    if (frames.length <= 1) return
    const intervalMs = Math.max(40, Math.round(animDuration / frames.length))
    timerRef.current = window.setInterval(() => {
      setIdx(i => (i + 1) % frames.length)
    }, intervalMs)
  }

  function stopAnim() {
    if (timerRef.current !== null) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
    setIdx(0)
  }

  useEffect(() => () => { if (timerRef.current !== null) clearInterval(timerRef.current) }, [])

  const src = frames.length > 0 ? frames[idx] : firstFrame
  if (!src) return null

  return (
    <img
      src={src}
      alt={alt}
      draggable={false}
      className={className}
      onMouseEnter={startAnim}
      onMouseLeave={stopAnim}
    />
  )
}
