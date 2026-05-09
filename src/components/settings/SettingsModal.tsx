import { useEffect } from 'react'
import { Film, Timer, Trash2, X } from 'lucide-react'
import { useSettingsStore } from '@/stores/settingsStore'
import { clearThumbnailCache } from '@/hooks/useThumbnail'

interface SettingsModalProps {
  onClose: () => void
}

function Row({ label, icon, children }: { label: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2 text-sm text-explorer-text/80">
        <span className="text-explorer-muted">{icon}</span>
        {label}
      </div>
      {children}
    </div>
  )
}

export function SettingsModal({ onClose }: SettingsModalProps) {
  const {
    videoFrameCount,
    videoAnimDuration,
    setVideoFrameCount,
    setVideoAnimDuration,
  } = useSettingsStore()

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  function handleClearCache() {
    clearThumbnailCache()
    onClose()
  }

  const intervalMs = Math.max(40, Math.round(videoAnimDuration / videoFrameCount))

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="bg-popover border border-explorer-border rounded-xl shadow-2xl w-[420px] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-explorer-border">
          <h2 className="text-sm font-semibold text-explorer-text">Configuración de miniaturas</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="text-explorer-muted hover:text-explorer-text transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="flex flex-col gap-6 px-5 py-5">
          {/* Frames por video */}
          <Row label="Frames por video" icon={<Film size={14} />}>
            <div className="flex items-center gap-3">
              <input
                type="range"
                min={4}
                max={120}
                step={1}
                value={videoFrameCount}
                onChange={(e) => setVideoFrameCount(Number(e.target.value))}
                className="flex-1 h-1.5 accent-blue-500 cursor-pointer"
              />
              <span className="text-sm font-mono text-blue-400 w-14 text-right tabular-nums">
                {videoFrameCount} frames
              </span>
            </div>
            <p className="text-[11px] text-explorer-muted leading-tight">
              Para un video de 2 min → 1 frame cada{' '}
              <span className="text-explorer-text/70">
                {(120 / videoFrameCount).toFixed(1)}s
              </span>
              . Más frames = mejor cobertura pero extracción más lenta.
            </p>
          </Row>

          {/* Duración de animación */}
          <Row label="Duración de animación" icon={<Timer size={14} />}>
            <div className="flex items-center gap-3">
              <input
                type="range"
                min={1000}
                max={20000}
                step={500}
                value={videoAnimDuration}
                onChange={(e) => setVideoAnimDuration(Number(e.target.value))}
                className="flex-1 h-1.5 accent-blue-500 cursor-pointer"
              />
              <span className="text-sm font-mono text-blue-400 w-14 text-right tabular-nums">
                {(videoAnimDuration / 1000).toFixed(1)}s
              </span>
            </div>
            <p className="text-[11px] text-explorer-muted leading-tight">
              Cada frame se muestra{' '}
              <span className="text-explorer-text/70">{intervalMs}ms</span>
              {' '}— el ciclo completo dura {(videoAnimDuration / 1000).toFixed(1)}s al hacer hover.
            </p>
          </Row>

          {/* Separador */}
          <div className="border-t border-explorer-border/60" />

          {/* Limpiar caché */}
          <Row label="Caché de miniaturas" icon={<Trash2 size={14} />}>
            <p className="text-[11px] text-explorer-muted leading-tight">
              Si cambiaste el número de frames, limpia la caché para que todas las miniaturas
              se regeneren con la nueva configuración.
            </p>
            <button
              type="button"
              onClick={handleClearCache}
              className="self-start flex items-center gap-2 px-3 py-1.5 text-xs rounded-md bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500/20 hover:border-red-500/50 transition-colors"
            >
              <Trash2 size={12} />
              Limpiar caché y cerrar
            </button>
          </Row>
        </div>

        {/* Footer */}
        <div className="flex justify-end px-5 py-3 border-t border-explorer-border">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-sm rounded-md bg-blue-500/20 border border-blue-500/40 text-blue-400 hover:bg-blue-500/30 transition-colors"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  )
}
