import { useState, useRef } from 'react'

interface VideoThumbnailProps {
  src: string
  alt?: string
  className?: string
  onError?: () => void
}

export function VideoThumbnail({ src, alt, className, onError }: VideoThumbnailProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [ready, setReady] = useState(false)

  function handleLoadedMetadata() {
    const v = videoRef.current
    if (!v || !isFinite(v.duration) || v.duration <= 0) return
    // Frame representativo: 10% de duración para evitar inicio negro
    v.currentTime = Math.min(v.duration * 0.1, 3)
    setReady(true)
  }

  function handleMouseEnter() {
    const v = videoRef.current
    if (!v || !ready) return
    v.play().catch(() => {})
  }

  function handleMouseLeave() {
    const v = videoRef.current
    if (!v) return
    v.pause()
    if (isFinite(v.duration) && v.duration > 0) {
      v.currentTime = Math.min(v.duration * 0.1, 3)
    }
  }

  return (
    <video
      ref={videoRef}
      src={src}
      muted
      loop
      playsInline
      preload="metadata"
      aria-label={alt}
      className={className}
      onLoadedMetadata={handleLoadedMetadata}
      onError={onError}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    />
  )
}
