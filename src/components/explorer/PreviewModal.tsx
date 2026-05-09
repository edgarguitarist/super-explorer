import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { convertFileSrc } from '@tauri-apps/api/core'
import type { FileEntry } from '@/types/fs'

const IMG_EXTS = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg', 'ico', 'avif'])
const VIDEO_EXTS = new Set(['mp4', 'webm', 'mov', 'avi', 'mkv', 'wmv'])

export function isPreviewable(entry: FileEntry): boolean {
  if (entry.is_dir) return false
  const ext = (entry.extension ?? '').toLowerCase()
  return IMG_EXTS.has(ext) || VIDEO_EXTS.has(ext)
}

interface PreviewModalProps {
  entry: FileEntry
  mediaEntries: FileEntry[]
  onClose: () => void
}

export function PreviewModal({ entry, mediaEntries, onClose }: PreviewModalProps) {
  const [idx, setIdx] = useState(() =>
    Math.max(0, mediaEntries.findIndex((e) => e.path === entry.path))
  )

  const current = mediaEntries[idx] ?? entry
  const ext = (current.extension ?? '').toLowerCase()
  const isImage = IMG_EXTS.has(ext)
  const src = convertFileSrc(current.path)
  const canPrev = idx > 0
  const canNext = idx < mediaEntries.length - 1

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowLeft') setIdx((i) => Math.max(0, i - 1))
      if (e.key === 'ArrowRight') setIdx((i) => Math.min(mediaEntries.length - 1, i + 1))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, mediaEntries.length])

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center"
      onClick={onClose}
    >
      {/* Botón cerrar */}
      <button
        onClick={(e) => { e.stopPropagation(); onClose() }}
        className="absolute top-4 right-4 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white/60 hover:text-white transition-all hover:scale-110"
        title="Cerrar (Esc)"
      >
        <X size={18} />
      </button>

      {/* Botón anterior */}
      {canPrev && (
        <button
          onClick={(e) => { e.stopPropagation(); setIdx((i) => i - 1) }}
          className="absolute left-4 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white/60 hover:text-white transition-all hover:scale-110"
          title="Anterior (←)"
        >
          <ChevronLeft size={24} />
        </button>
      )}

      {/* Contenido */}
      <div
        className="flex items-center justify-center max-w-[88vw] max-h-[88vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {isImage ? (
          <img
            key={current.path}
            src={src}
            alt={current.name}
            draggable={false}
            className="max-w-full max-h-[88vh] object-contain rounded-xl shadow-2xl ring-1 ring-white/10"
          />
        ) : (
          <video
            key={current.path}
            src={src}
            controls
            autoPlay
            className="max-w-full max-h-[88vh] rounded-xl shadow-2xl ring-1 ring-white/10 bg-black"
          />
        )}
      </div>

      {/* Botón siguiente */}
      {canNext && (
        <button
          onClick={(e) => { e.stopPropagation(); setIdx((i) => i + 1) }}
          className="absolute right-4 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white/60 hover:text-white transition-all hover:scale-110"
          title="Siguiente (→)"
        >
          <ChevronRight size={24} />
        </button>
      )}

      {/* Caption */}
      <div className="absolute bottom-5 left-0 right-0 flex justify-center pointer-events-none">
        <div className="px-4 py-2 rounded-full bg-black/60 backdrop-blur-sm text-sm text-center max-w-[60vw] truncate ring-1 ring-white/10">
          <span className="text-white font-medium">{current.name}</span>
          {mediaEntries.length > 1 && (
            <span className="ml-2 text-white/40 tabular-nums">{idx + 1} / {mediaEntries.length}</span>
          )}
        </div>
      </div>
    </div>
  )
}
