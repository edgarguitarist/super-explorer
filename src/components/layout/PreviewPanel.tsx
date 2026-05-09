import { useMemo } from 'react'
import { convertFileSrc } from '@tauri-apps/api/core'
import { File, FileImage, Folder } from 'lucide-react'
import { formatBytes, formatDate } from '@/lib/format'
import { useSelectedEntry } from '@/hooks/useSelectedEntry'
import { IMG_EXTS, VIDEO_EXTS } from '@/hooks/useThumbnail'
import {
  AudioPlayerProvider,
  AudioPlayerButton,
  AudioPlayerProgress,
  AudioPlayerTime,
  AudioPlayerDuration,
  AudioPlayerSpeed,
} from '@/components/ui/audio-player'
import { Waveform, generateWaveformData } from '@/components/ui/waveform'
import { BarVisualizer } from '@/components/ui/bar-visualizer'
import { CodePreview, TEXT_EXTS } from '@/components/ui/code-preview'
import type { AudioPlayerItem } from '@/components/ui/audio-player'

const AUDIO_EXTS = new Set(['mp3', 'wav', 'flac', 'aac', 'm4a', 'ogg'])

export function PreviewPanel() {
  const entry = useSelectedEntry()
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

  const ext = (entry.extension ?? '').toLowerCase()
  const isImage = IMG_EXTS.has(ext)
  const isVideo = VIDEO_EXTS.has(ext)
  const isAudio = AUDIO_EXTS.has(ext)
  const isText = !entry.is_dir && !isImage && !isVideo && !isAudio && TEXT_EXTS.has(ext)
  const src = !entry.is_dir ? convertFileSrc(entry.path) : ''
  const sizeValue = entry.cached_size_bytes ?? entry.size_bytes

  // Para archivos de texto el editor ocupa toda la columna — sin bloque de media
  if (isText) {
    return (
      <aside
        className="preview-panel shrink-0 flex flex-col bg-explorer-surface border-l border-explorer-border overflow-hidden"
      >
        {/* Badge de lenguaje */}
        <div className="flex items-center gap-2 px-3 py-1.5 border-b border-explorer-border bg-explorer-bg shrink-0">
          <span className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">
            {ext || 'txt'}
          </span>
          <span className="ml-auto text-[10px] text-muted-foreground/60 truncate max-w-[60%]" title={entry.name}>
            {entry.name}
          </span>
        </div>

        {/* Editor Monaco — ocupa todo el espacio restante */}
        <div className="flex-1 min-h-0 overflow-hidden">
          <CodePreview key={entry.path} path={entry.path} ext={ext} />
        </div>

        {/* Metadata compacta */}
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
        {isImage && (
          <img
            key={entry.path}
            src={src}
            alt={entry.name}
            draggable={false}
            className="max-w-full max-h-full object-contain"
            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
          />
        )}
        {isVideo && (
          <video
            key={entry.path}
            src={src}
            controls
            preload="metadata"
            className="max-w-full max-h-full bg-black rounded-md shadow-lg"
          />
        )}
        {isAudio && (
          <AudioPreview key={entry.path} src={src} name={entry.name} />
        )}
        {!isImage && !isVideo && !isAudio && (
          entry.is_dir
            ? <Folder size={56} className="text-amber-400/40" />
            : <File size={56} className="text-muted-foreground/30" />
        )}
      </div>

      {/* Metadata */}
      <div className="shrink-0 p-3 border-t border-explorer-border space-y-2.5">
        <p
          className="text-sm font-medium text-explorer-text break-all leading-snug"
          title={entry.path}
        >
          {entry.name}
        </p>

        <div className="space-y-1.5">
          <Row label="Tipo" value={entry.is_dir ? 'Carpeta' : (ext.toUpperCase() || '—')} />
          <Row label="Tamaño" value={sizeValue != null ? formatBytes(sizeValue) : '—'} />
          <Row label="Modificado" value={formatDate(entry.modified_at)} />
          {entry.is_readonly && <Row label="Acceso" value="Solo lectura" />}
        </div>
      </div>
    </aside>
  )
}

// ── Audio Preview con ElevenLabs UI ──────────────────────────────────────────

function AudioPreview({ src, name }: { src: string; name: string }) {
  const item = useMemo<AudioPlayerItem>(
    () => ({ id: src, src, label: name }),
    [src, name]
  )
  const waveformData = useMemo(() => generateWaveformData(56, src.length), [src])

  return (
    <AudioPlayerProvider item={item}>
      <AudioPreviewInner waveformData={waveformData} />
    </AudioPlayerProvider>
  )
}

function AudioPreviewInner({ waveformData }: { waveformData: number[] }) {
  return (
    <div className="w-full px-4 py-5 flex flex-col gap-4">
      <div className="h-[72px] rounded-xl overflow-hidden bg-primary/5 border border-primary/10 p-3">
        <BarVisualizer state="speaking" demo barCount={24} minHeight={15} maxHeight={90} centerAlign className="h-full" />
      </div>
      <div className="rounded-lg overflow-hidden px-1">
        <Waveform data={waveformData} height={40} barWidth={3} barGap={2} barRadius={2} fadeEdges className="w-full" />
      </div>
      <div className="flex flex-col gap-2">
        <AudioPlayerProgress className="w-full" />
        <div className="flex items-center gap-2">
          <AudioPlayerButton className="bg-primary text-primary-foreground shrink-0" />
          <div className="flex items-center gap-1 text-muted-foreground text-xs tabular-nums">
            <AudioPlayerTime />
            <span>/</span>
            <AudioPlayerDuration />
          </div>
          <div className="ml-auto">
            <AudioPlayerSpeed />
          </div>
        </div>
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
