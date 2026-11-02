import { useMemo } from 'react'
import { File, FileImage, Folder, Music } from 'lucide-react'
import { useFileSrc } from '@/hooks/useFileSrc'
import { formatBytes, formatDate } from '@/lib/format'
import { useSelectedEntry } from '@/hooks/useSelectedEntry'
import { IMG_EXTS, VIDEO_EXTS } from '@/hooks/useThumbnail'
import {
  AudioPlayerProvider,
  AudioPlayerButton,
  AudioPlayerSpeed,
  useAudioPlayer,
} from '@/components/ui/audio-player'
import { Waveform, generateWaveformData } from '@/components/ui/waveform'
import { CodePreview, TEXT_EXTS } from '@/components/ui/code-preview'
import { VideoPlayer } from '@/components/ui/VideoPlayer'
import type { AudioPlayerItem } from '@/components/ui/audio-player'

const AUDIO_EXTS = new Set(['mp3', 'wav', 'flac', 'aac', 'm4a', 'ogg'])

export function PreviewPanel() {
  const entry = useSelectedEntry()
  const ext = (entry?.extension ?? '').toLowerCase()
  const isImage = IMG_EXTS.has(ext)
  const isVideo = VIDEO_EXTS.has(ext)
  const isAudio = AUDIO_EXTS.has(ext)
  // Solo se pide (y, si es del celular, se copia) lo que se va a mostrar.
  const src = useFileSrc(entry && !entry.is_dir && (isImage || isVideo || isAudio) ? entry.path : null)

  if (!entry) {
    return (
      <aside className="preview-panel shrink-0 flex flex-col items-center justify-center bg-explorer-surface border-l border-explorer-border">
        <FileImage size={32} className="text-muted-foreground/30 mb-2" />
        <p className="text-[11px] text-muted-foreground/50 text-center px-6 leading-relaxed">
          Haz clic en un archivo para ver su vista previa
        </p>
      </aside>
    )
  }

  const isText = !entry.is_dir && !isImage && !isVideo && !isAudio && TEXT_EXTS.has(ext)
  const sizeValue = entry.cached_size_bytes ?? entry.size_bytes

  if (isText) {
    return (
      <aside className="preview-panel shrink-0 flex flex-col bg-explorer-surface border-l border-explorer-border overflow-hidden">
        <div className="flex items-center gap-2 px-3 py-1.5 border-b border-explorer-border bg-explorer-bg shrink-0">
          <span className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">
            {ext || 'txt'}
          </span>
          <span className="ml-auto text-[10px] text-muted-foreground/60 truncate max-w-[60%]" title={entry.name}>
            {entry.name}
          </span>
        </div>
        <div className="flex-1 min-h-0 overflow-hidden">
          <CodePreview key={entry.path} path={entry.path} ext={ext} />
        </div>
        <div className="shrink-0 px-3 py-2 border-t border-explorer-border flex items-center gap-3 text-[10px] text-muted-foreground">
          <span>{sizeValue != null ? formatBytes(sizeValue) : '—'}</span>
          <span className="text-explorer-border">·</span>
          <span>{formatDate(entry.modified_at)}</span>
          {entry.is_readonly && (
            <>
              <span className="text-explorer-border">·</span>
              <span className="text-amber-500/80">Solo lectura</span>
            </>
          )}
        </div>
      </aside>
    )
  }

  return (
    <aside className="preview-panel shrink-0 flex flex-col bg-explorer-surface border-l border-explorer-border overflow-hidden">
      {/* Área de preview multimedia */}
      <div className="flex-1 flex items-center justify-center bg-black/20 overflow-hidden min-h-0">
        {(isImage || isVideo || isAudio) && !src && (
          <p className="text-[11px] text-muted-foreground animate-pulse">Copiando del celular…</p>
        )}
        {isImage && src && (
          <img
            key={entry.path}
            src={src}
            alt={entry.name}
            draggable={false}
            className="max-w-full max-h-full object-contain"
            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
          />
        )}
        {isVideo && src && (
          <VideoPlayer key={entry.path} src={src} className="w-full h-full" />
        )}
        {isAudio && src && (
          <AudioPreview key={entry.path} src={src} name={entry.name} ext={ext} />
        )}
        {!isImage && !isVideo && !isAudio && (
          entry.is_dir
            ? <Folder size={56} className="text-amber-400/40" />
            : <File size={56} className="text-muted-foreground/30" />
        )}
      </div>

      {/* Metadata — oculta para audio (ya tiene su propio layout) */}
      {!isAudio && (
        <div className="shrink-0 p-3 border-t border-explorer-border space-y-2.5">
          <p className="text-sm font-medium text-explorer-text break-all leading-snug" title={entry.path}>
            {entry.name}
          </p>
          <div className="space-y-1.5">
            <Row label="Tipo" value={entry.is_dir ? 'Carpeta' : (ext.toUpperCase() || '—')} />
            <Row label="Tamaño" value={sizeValue != null ? formatBytes(sizeValue) : '—'} />
            <Row label="Modificado" value={formatDate(entry.modified_at)} />
            {entry.is_readonly && <Row label="Acceso" value="Solo lectura" />}
          </div>
        </div>
      )}
    </aside>
  )
}

// ── Audio Preview minimalista ─────────────────────────────────────────────────

function AudioPreview({ src, name, ext }: { src: string; name: string; ext: string }) {
  const item = useMemo<AudioPlayerItem>(
    () => ({ id: src, src, label: name }),
    [src, name]
  )
  const waveformData = useMemo(() => generateWaveformData(64, src.length), [src])

  return (
    <AudioPlayerProvider item={item}>
      <AudioPreviewInner name={name} ext={ext} waveformData={waveformData} />
    </AudioPlayerProvider>
  )
}

const EXT_GRADIENT: Record<string, string> = {
  mp3:  'from-violet-600 via-purple-700 to-indigo-800',
  wav:  'from-blue-600 via-cyan-700 to-teal-800',
  flac: 'from-emerald-600 via-green-700 to-teal-800',
  aac:  'from-orange-600 via-amber-700 to-yellow-800',
  m4a:  'from-pink-600 via-rose-700 to-red-800',
  ogg:  'from-sky-600 via-blue-700 to-indigo-800',
}

function AudioPreviewInner({
  name,
  ext,
  waveformData,
}: {
  name: string
  ext: string
  waveformData: number[]
}) {
  const { currentTime, duration, seek } = useAudioPlayer()
  const progress = duration > 0 ? currentTime / duration : 0
  const gradient = EXT_GRADIENT[ext] ?? 'from-slate-600 via-gray-700 to-zinc-800'

  function handleBarClick(index: number) {
    if (duration <= 0) return
    seek((index / waveformData.length) * duration)
  }

  function formatTime(s: number) {
    if (!isFinite(s) || isNaN(s)) return '--:--'
    const m = Math.floor(s / 60)
    const sec = Math.floor(s % 60)
    return `${m}:${String(sec).padStart(2, '0')}`
  }

  return (
    <div className="w-full flex flex-col items-center gap-5 px-5 py-6">
      {/* Album art placeholder */}
      <div
        className={`w-32 h-32 rounded-2xl bg-gradient-to-br ${gradient} flex items-center justify-center shadow-xl shrink-0`}
      >
        <Music size={40} className="text-white/70" />
      </div>

      {/* Título */}
      <div className="w-full text-center">
        <p className="text-sm font-semibold text-explorer-text truncate leading-snug" title={name}>
          {name.replace(/\.[^.]+$/, '')}
        </p>
        <p className="text-[11px] text-muted-foreground mt-0.5 uppercase tracking-widest">{ext}</p>
      </div>

      {/* Waveform como progreso interactivo */}
      <div className="w-full">
        <Waveform
          data={waveformData}
          height={36}
          barWidth={2}
          barGap={1.5}
          barRadius={2}
          fadeEdges={false}
          progress={progress}
          onBarClick={handleBarClick}
          className="w-full cursor-pointer"
        />
        <div className="flex justify-between text-[10px] text-muted-foreground tabular-nums mt-1.5 px-0.5">
          <span>{formatTime(currentTime)}</span>
          <span>{formatTime(duration)}</span>
        </div>
      </div>

      {/* Controles */}
      <div className="flex items-center gap-4">
        <AudioPlayerSpeed />
        <AudioPlayerButton className="w-11 h-11 bg-primary text-primary-foreground shadow-lg shadow-primary/30" />
        <div className="w-10" />
      </div>
    </div>
  )
}

// ── Fila de metadata ──────────────────────────────────────────────────────────

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-2 text-xs">
      <span className="text-muted-foreground shrink-0">{label}</span>
      <span className="text-explorer-text/70 text-right truncate" title={value}>{value}</span>
    </div>
  )
}
