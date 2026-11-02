import { useState, useEffect } from 'react'
import { convertFileSrc } from '@tauri-apps/api/core'
import { isMtpPath } from '@/lib/utils'
import { useSettingsStore } from '@/stores/settingsStore'

export const IMG_EXTS = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg', 'ico', 'avif'])
export const VIDEO_EXTS = new Set(['mp4', 'webm', 'mov', 'avi', 'mkv', 'wmv'])

export type ThumbnailState =
  | { type: 'image'; url: string }
  | { type: 'video'; firstFrame: string; frames: string[] }
  | { type: 'video-loading' }
  | { type: 'none' }

// Cache: clave = "path:frameCount"
// 'error' = falló permanentemente; string[] = frames OK; undefined = no intentado
const frameCache = new Map<string, string[] | 'error'>()

// Semáforo — máximo 2 extracciones simultáneas
let active = 0
const MAX_CONCURRENT = 2
const waiters: Array<() => void> = []

function acquire(): Promise<void> {
  return new Promise(resolve => {
    if (active < MAX_CONCURRENT) { active++; resolve() }
    else waiters.push(() => { active++; resolve() })
  })
}

function release() {
  const next = waiters.shift()
  if (next) next()
  else active--
}

function seekTo(video: HTMLVideoElement, time: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      video.removeEventListener('seeked', done)
      reject(new Error(`seek timeout at ${time.toFixed(2)}s`))
    }, 5000) // 5s — MKV/AVI con índice dañado pueden ser lentos

    function done() {
      clearTimeout(timer)
      video.removeEventListener('seeked', done)
      resolve()
    }

    video.addEventListener('seeked', done)
    video.currentTime = Math.max(0, time)
  })
}

// Espera canplay o timeout — inicializa el pipeline de decodificación antes de seek
function waitCanPlay(video: HTMLVideoElement): Promise<void> {
  return new Promise(resolve => {
    if (video.readyState >= 3) { resolve(); return }
    const timer = setTimeout(resolve, 3000) // continuar igual si no dispara
    video.addEventListener('canplay', () => { clearTimeout(timer); resolve() }, { once: true })
  })
}

// Extrae frames con un <video> anclado al body (garantiza carga en WebView2)
// y con crossOrigin='anonymous' para que canvas.toDataURL() no falle por CORS.
// El elemento se posiciona fuera de pantalla SIN opacity/visibility para que
// el browser decodifique los frames correctamente (opacity:0 bloquea drawImage).
async function extractFrames(
  url: string,
  frameCount: number,
  isCancelled: () => boolean,
  onFirstFrame: (dataUrl: string) => void,
): Promise<{ frames: string[]; completed: boolean }> {
  const video = document.createElement('video')
  video.muted = true
  video.preload = 'auto'
  video.playsInline = true
  // crossOrigin='anonymous' es obligatorio: sin él canvas.toDataURL() lanza SecurityError
  // porque el origen de la app (http://localhost o tauri://) difiere del origen asset://
  video.crossOrigin = 'anonymous'
  // Posicionado fuera de pantalla pero SIN opacity/visibility —
  // opacity:0 hace que Chrome no decodifique frames para canvas.drawImage
  video.style.cssText = [
    'position:fixed',
    'top:-9999px',
    'left:-9999px',
    'width:320px',
    'height:180px',
    'pointer-events:none',
    'z-index:-9999',
  ].join(';')

  document.body.appendChild(video)

  try {
    // Esperar carga de metadatos con timeout de 12 segundos
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new Error(`metadata timeout: ${url}`)),
        12000,
      )

      video.addEventListener('loadedmetadata', () => {
        clearTimeout(timer)
        resolve()
      }, { once: true })

      video.addEventListener('error', () => {
        clearTimeout(timer)
        reject(new Error(`video error: ${video.error?.message ?? 'unknown'}`))
      }, { once: true })

      video.src = url
      video.load()
    })

    if (isCancelled()) return { frames: [], completed: false }

    const duration = video.duration
    console.log(`[thumb] metadata OK — duration=${duration.toFixed(2)}s size=${video.videoWidth}x${video.videoHeight} url=${url.slice(-60)}`)
    if (!isFinite(duration) || duration <= 0) {
      console.warn('[thumb] duration inválida, abortando')
      return { frames: [], completed: true }
    }

    // Priming: inicializa el pipeline de decodificación antes de hacer seeks.
    // Algunos codecs (HEVC, AVC en MKV) no responden a seekTo() hasta que el
    // decodificador ha arrancado al menos un frame.
    try {
      await video.play()
      video.pause()
      video.currentTime = 0
    } catch { /* ignorar — algunos formatos no soportan play() antes de seek */ }

    // Esperar canplay para asegurar que el decodificador esté listo
    await waitCanPlay(video)
    if (isCancelled()) return { frames: [], completed: false }

    const vw = video.videoWidth || 320
    const vh = video.videoHeight || 180
    const W = 200
    const H = Math.max(1, Math.round((W / vw) * vh))

    const canvas = document.createElement('canvas')
    canvas.width = W
    canvas.height = H
    const ctx = canvas.getContext('2d')
    if (!ctx) return { frames: [], completed: true }

    // Distribuir frameCount timestamps entre 2% y 98% de la duración
    const timestamps = Array.from({ length: frameCount }, (_, i) =>
      duration * 0.02 + (duration * 0.96 * i) / Math.max(1, frameCount - 1)
    )

    const frames: string[] = []
    let loopCancelled = false
    let consecutiveFails = 0
    // Presupuesto máximo de tiempo para evitar que la extracción cuelgue indefinidamente.
    // Permite cachear frames parciales si el video es lento/incompatible con seeking.
    const budgetMs = Math.min(30000, frameCount * 2000)
    const deadline = Date.now() + budgetMs

    for (const ts of timestamps) {
      if (isCancelled()) { loopCancelled = true; break }
      if (Date.now() > deadline) {
        console.warn(`[thumb] budget agotado (${budgetMs}ms), guardando ${frames.length} frames parciales`)
        break
      }
      try {
        await seekTo(video, Math.min(ts, duration - 0.05))
        if (isCancelled()) { loopCancelled = true; break }
        ctx.drawImage(video, 0, 0, W, H)
        const dataUrl = canvas.toDataURL('image/jpeg', 0.72)
        frames.push(dataUrl)
        consecutiveFails = 0
        if (frames.length === 1) {
          console.log(`[thumb] primer frame extraído en t=${ts.toFixed(2)}s`)
          onFirstFrame(dataUrl)
        }
      } catch (err) {
        consecutiveFails++
        console.warn(`[thumb] seek falló en t=${ts.toFixed(2)}s:`, err, `(fallo #${consecutiveFails})`)
        // Si 5 seeks seguidos fallan, el video probablemente no soporta seeking — abandonar
        if (consecutiveFails >= 5) {
          console.error('[thumb] 5 seeks consecutivos fallaron, abortando extracción')
          break
        }
      }
    }
    console.log(`[thumb] extracción finalizada — ${frames.length}/${frameCount} frames, cancelled=${loopCancelled}`)

    // completed=true si terminó normalmente o por budget/fails (cacheable);
    // completed=false solo si fue cancelado por desmonte del componente (no cachear)
    return { frames, completed: !loopCancelled }
  } finally {
    document.body.removeChild(video)
  }
}

export function clearThumbnailCache() {
  frameCache.clear()
}

export function useThumbnail(path: string, ext: string | null): ThumbnailState {
  const videoFrameCount = useSettingsStore(s => s.videoFrameCount)
  const normExt = (ext ?? '').toLowerCase()
  const cacheKey = `${path}:${videoFrameCount}`

  // shortcut: sin miniaturas para el celular (habría que copiar cada foto); WPD trae
  // miniaturas propias (WPD_RESOURCE_THUMBNAIL) si algún día hacen falta.
  const mtp = isMtpPath(path)

  const [state, setState] = useState<ThumbnailState>(() => {
    if (mtp) return { type: 'none' }
    if (IMG_EXTS.has(normExt)) return { type: 'image', url: convertFileSrc(path) }
    if (!VIDEO_EXTS.has(normExt)) return { type: 'none' }
    const cached = frameCache.get(cacheKey)
    if (cached === undefined) return { type: 'video-loading' }
    if (cached === 'error') return { type: 'none' }
    return { type: 'video', firstFrame: cached[0], frames: cached }
  })

  useEffect(() => {
    if (mtp || !VIDEO_EXTS.has(normExt)) return

    const cached = frameCache.get(cacheKey)
    if (cached !== undefined) {
      setState(cached === 'error'
        ? { type: 'none' }
        : { type: 'video', firstFrame: cached[0], frames: cached }
      )
      return
    }

    let cancelled = false
    setState({ type: 'video-loading' })

    async function run() {
      await acquire()
      if (cancelled) { release(); return }

      try {
        const { frames, completed } = await extractFrames(
          convertFileSrc(path),
          videoFrameCount,
          () => cancelled,
          (first) => {
            if (!cancelled) setState({ type: 'video', firstFrame: first, frames: [first] })
          },
        )

        // Solo cachear si la extracción completó (no fue cancelada por scroll/desmonte)
        if (completed) {
          if (frames.length > 0) {
            frameCache.set(cacheKey, frames)
            if (!cancelled) setState({ type: 'video', firstFrame: frames[0], frames })
          } else {
            frameCache.set(cacheKey, 'error')
            if (!cancelled) setState({ type: 'none' })
          }
        }
      } catch (err) {
        // Error irrecuperable (timeout de metadatos, error de carga)
        console.error('[thumb] extracción fallida:', err)
        frameCache.set(cacheKey, 'error')
        if (!cancelled) setState({ type: 'none' })
      } finally {
        release()
      }
    }

    run()
    return () => { cancelled = true }
  }, [path, normExt, cacheKey, videoFrameCount])

  return state
}
