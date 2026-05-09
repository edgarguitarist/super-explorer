import { useState, useEffect } from 'react'
import { convertFileSrc } from '@tauri-apps/api/core'

export const IMG_EXTS = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg', 'ico', 'avif'])
export const VIDEO_EXTS = new Set(['mp4', 'webm', 'mov', 'avi', 'mkv', 'wmv'])

export type ThumbnailState =
  | { type: 'image'; url: string }
  | { type: 'video'; firstFrame: string; frames: string[] }
  | { type: 'none' }

const FRAME_COUNT = 6

// Cache de miniaturas ya extraídas — evita re-extraer al hacer scroll
const cache = new Map<string, ThumbnailState>()

function captureFrameAt(video: HTMLVideoElement, time: number, w: number, h: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      video.removeEventListener('seeked', onSeeked)
      reject(new Error('seek timeout'))
    }, 4000)

    function onSeeked() {
      clearTimeout(timer)
      video.removeEventListener('seeked', onSeeked)
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d')
      if (!ctx) { reject(new Error('no ctx')); return }
      ctx.drawImage(video, 0, 0, w, h)
      resolve(canvas.toDataURL('image/jpeg', 0.65))
    }

    video.addEventListener('seeked', onSeeked)
    video.currentTime = Math.max(0, Math.min(time, video.duration - 0.05))
  })
}

export function useThumbnail(path: string, ext: string | null): ThumbnailState {
  const lext = (ext ?? '').toLowerCase()

  const [state, setState] = useState<ThumbnailState>(() => {
    if (IMG_EXTS.has(lext)) return { type: 'image', url: convertFileSrc(path) }
    if (VIDEO_EXTS.has(lext)) return cache.get(path) ?? { type: 'video', firstFrame: '', frames: [] }
    return { type: 'none' }
  })

  useEffect(() => {
    if (!VIDEO_EXTS.has(lext)) return

    // Si ya está en caché, aplicar inmediatamente sin re-extraer
    const cached = cache.get(path)
    if (cached) {
      setState(cached)
      return
    }

    let cancelled = false
    const video = document.createElement('video')
    video.src = convertFileSrc(path)
    video.muted = true
    video.preload = 'metadata'
    // Sin crossOrigin — el protocolo asset:// de Tauri es local y no necesita CORS

    function onLoadError() {
      if (!cancelled) {
        const s: ThumbnailState = { type: 'none' }
        cache.set(path, s)
        setState(s)
      }
    }

    async function extractFrames() {
      // Desregistrar el handler de error ANTES de cualquier operación asíncrona
      // para que el video.src = '' final no dispare onLoadError
      video.removeEventListener('error', onLoadError)

      if (cancelled) return

      const duration = isFinite(video.duration) && video.duration > 0 ? video.duration : 10
      const vw = video.videoWidth || 320
      const vh = video.videoHeight || 180
      const w = 192
      const h = Math.round((w / vw) * vh) || 108

      const timestamps = Array.from({ length: FRAME_COUNT }, (_, i) =>
        duration * 0.05 + (duration * 0.9 * i) / Math.max(1, FRAME_COUNT - 1)
      )

      const frames: string[] = []
      for (const t of timestamps) {
        if (cancelled) break
        try {
          const frame = await captureFrameAt(video, t, w, h)
          frames.push(frame)
          // Mostrar el primer frame lo antes posible
          if (frames.length === 1 && !cancelled) {
            setState({ type: 'video', firstFrame: frame, frames: [frame] })
          }
        } catch {
          // frame fallido por timeout o ctx null — ignorar
        }
      }

      if (!cancelled) {
        const next: ThumbnailState = frames.length > 0
          ? { type: 'video', firstFrame: frames[0], frames }
          : { type: 'none' }
        cache.set(path, next)
        setState(next)
      }

      // Limpiar el elemento video sin disparar handlers
      video.src = ''
    }

    video.addEventListener('loadedmetadata', extractFrames)
    video.addEventListener('error', onLoadError)

    return () => {
      cancelled = true
      video.removeEventListener('loadedmetadata', extractFrames)
      video.removeEventListener('error', onLoadError)
      video.src = ''
    }
  }, [path, lext])

  return state
}
