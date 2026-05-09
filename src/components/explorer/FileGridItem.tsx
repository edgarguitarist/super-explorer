import { useEffect, useRef } from 'react'
import { Loader2 } from 'lucide-react'
import { formatBytes } from '@/lib/format'
import { useExplorerStore } from '@/stores/explorerStore'
import { useScanStore } from '@/stores/scanStore'
import { useSettingsStore } from '@/stores/settingsStore'
import { useThumbnail } from '@/hooks/useThumbnail'
import { VideoThumbnail } from '@/components/explorer/VideoThumbnail'
import { isPreviewable } from '@/components/explorer/PreviewModal'
import { FileIcon } from '@/components/ui/FileIcon'
import type { FileEntry } from '@/types/fs'

interface FileGridItemProps {
  entry: FileEntry
  totalDirSize: number
  thumbnailSize: number
  onShiftSelect: (path: string) => void
  onPreview: (entry: FileEntry) => void
  isRenaming?: boolean
  onRenameCommit?: (newName: string) => void
  onRenameCancel?: () => void
  style?: React.CSSProperties
}

export function FileGridItem({
  entry,
  totalDirSize,
  thumbnailSize,
  onShiftSelect,
  onPreview,
  isRenaming = false,
  onRenameCommit,
  onRenameCancel,
  style,
}: FileGridItemProps) {
  const { selectedPaths, select, navigate } = useExplorerStore()
  const videoAnimDuration = useSettingsStore(s => s.videoAnimDuration)
  const scanning = useScanStore((s) => s.scans[entry.path]?.status === 'scanning')
  const isSelected = selectedPaths.has(entry.path)
  const thumb = useThumbnail(entry.path, entry.extension)
  const inputRef = useRef<HTMLInputElement>(null)

  const sizeValue = entry.cached_size_bytes ?? entry.size_bytes
  const pct = totalDirSize > 0 && sizeValue != null
    ? Math.min(100, (sizeValue / totalDirSize) * 100)
    : null

  useEffect(() => {
    if (!isRenaming || !inputRef.current) return
    inputRef.current.focus()
    const name = entry.name
    const dotIdx = entry.is_dir ? -1 : name.lastIndexOf('.')
    inputRef.current.setSelectionRange(0, dotIdx > 0 ? dotIdx : name.length)
  }, [isRenaming, entry.name, entry.is_dir])

  function handleRenameKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault()
      const newName = inputRef.current?.value.trim() ?? ''
      if (newName && newName !== entry.name) onRenameCommit?.(newName)
      else onRenameCancel?.()
    }
    if (e.key === 'Escape') { e.preventDefault(); onRenameCancel?.() }
  }

  function handleClick(e: React.MouseEvent) {
    e.stopPropagation()
    if (isRenaming) return
    if (e.shiftKey) onShiftSelect(entry.path)
    else select(entry.path, e.ctrlKey || e.metaKey)
  }

  function handleDoubleClick() {
    if (isRenaming) return
    if (entry.is_dir) navigate(entry.path)
    else if (isPreviewable(entry)) onPreview(entry)
  }

  const iconSize = Math.max(24, thumbnailSize * 0.45)

  return (
    <div
      style={{ ...style, width: thumbnailSize + 24 }}
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
      className={`flex flex-col items-center gap-1.5 p-2 rounded cursor-default select-none transition-colors group
        ${isSelected ? 'bg-explorer-selected ring-1 ring-blue-500' : 'hover:bg-explorer-hover'}`}
    >
      {/* Miniatura / Ícono */}
      <div
        className="flex items-center justify-center rounded overflow-hidden bg-explorer-surface shrink-0 relative"
        style={{ width: thumbnailSize, height: thumbnailSize }}
      >
        {thumb.type === 'image' && (
          <img
            src={thumb.url}
            alt={entry.name}
            className="w-full h-full object-cover"
            loading="lazy"
            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
          />
        )}
        {thumb.type === 'video' && (
          <VideoThumbnail
            firstFrame={thumb.firstFrame}
            frames={thumb.frames}
            animDuration={videoAnimDuration}
            alt={entry.name}
            className="w-full h-full object-cover"
          />
        )}
        {thumb.type === 'video-loading' && (
          <Loader2 size={iconSize * 0.5} className="animate-spin text-blue-400/40" />
        )}
        {thumb.type === 'none' && (
          <FileIcon ext={entry.extension} isDir={entry.is_dir} size={iconSize} />
        )}
        {entry.is_hidden && (
          <div className="absolute inset-0 bg-black/30 rounded" />
        )}
      </div>

      {/* Nombre o input de rename */}
      {isRenaming ? (
        <input
          ref={inputRef}
          type="text"
          aria-label="Nuevo nombre"
          defaultValue={entry.name}
          onKeyDown={handleRenameKeyDown}
          onBlur={() => onRenameCancel?.()}
          onClick={(e) => e.stopPropagation()}
          style={{ width: thumbnailSize + 8 }}
          className="text-xs bg-explorer-surface border border-blue-500 rounded px-1.5 py-0.5 text-explorer-text outline-none ring-1 ring-blue-500/50 text-center"
        />
      ) : (
        <span
          className={`text-xs text-center leading-tight line-clamp-2 w-full px-0.5
            ${isSelected ? 'text-explorer-text' : 'text-explorer-text'}
            ${entry.is_hidden ? 'opacity-50' : ''}`}
          style={{ maxWidth: thumbnailSize + 24 }}
          title={entry.name}
        >
          {entry.name}
        </span>
      )}

      {/* Tamaño + spinner de scan */}
      {!isRenaming && (
        <div className="text-[10px] text-explorer-muted flex items-center gap-1">
          {entry.is_dir ? (
            sizeValue != null ? (
              <span>{formatBytes(sizeValue)}</span>
            ) : scanning ? (
              <Loader2 size={10} className="animate-spin text-blue-400" />
            ) : null
          ) : (
            <span>{formatBytes(entry.size_bytes)}</span>
          )}
        </div>
      )}

      {/* Barra de % relativo al directorio */}
      {pct !== null && !isRenaming && (
        <div className="w-full h-0.5 rounded-full bg-explorer-border overflow-hidden">
          <div
            className={`h-full rounded-full ${pct > 70 ? 'bg-red-500' : pct > 40 ? 'bg-amber-500' : 'bg-blue-500'}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      )}
    </div>
  )
}
