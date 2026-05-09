import {
  Archive,
  File,
  FileCode,
  FileImage,
  FileSpreadsheet,
  FileText,
  Folder,
  Loader2,
  Music,
  Video,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { formatBytes } from '@/lib/format'
import { useExplorerStore } from '@/stores/explorerStore'
import { useScanStore } from '@/stores/scanStore'
import { useThumbnail } from '@/hooks/useThumbnail'
import { VideoThumbnail } from '@/components/explorer/VideoThumbnail'
import { isPreviewable } from '@/components/explorer/PreviewModal'
import type { FileEntry } from '@/types/fs'

const CODE_EXTS = new Set(['js', 'ts', 'jsx', 'tsx', 'py', 'rs', 'go', 'java', 'c', 'cpp', 'h', 'json', 'yaml', 'yml', 'toml', 'css', 'html', 'xml'])
const IMG_EXTS = new Set(['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp', 'bmp', 'ico'])
const AUDIO_EXTS = new Set(['mp3', 'wav', 'flac', 'aac', 'm4a', 'ogg'])
const VIDEO_EXTS = new Set(['mp4', 'avi', 'mkv', 'mov', 'wmv', 'webm'])
const ARCHIVE_EXTS = new Set(['zip', 'rar', '7z', 'tar', 'gz', 'bz2'])
const SHEET_EXTS = new Set(['xls', 'xlsx', 'ods', 'csv'])
const TEXT_EXTS = new Set(['txt', 'md', 'log', 'ini', 'conf'])

function getIcon(entry: FileEntry): LucideIcon {
  if (entry.is_dir) return Folder
  const ext = (entry.extension ?? '').toLowerCase()
  if (TEXT_EXTS.has(ext)) return FileText
  if (CODE_EXTS.has(ext)) return FileCode
  if (IMG_EXTS.has(ext)) return FileImage
  if (AUDIO_EXTS.has(ext)) return Music
  if (VIDEO_EXTS.has(ext)) return Video
  if (ARCHIVE_EXTS.has(ext)) return Archive
  if (SHEET_EXTS.has(ext)) return FileSpreadsheet
  return File
}

interface FileGridItemProps {
  entry: FileEntry
  totalDirSize: number
  thumbnailSize: number
  onShiftSelect: (path: string) => void
  onPreview: (entry: FileEntry) => void
  style?: React.CSSProperties
}

export function FileGridItem({ entry, totalDirSize, thumbnailSize, onShiftSelect, onPreview, style }: FileGridItemProps) {
  const { selectedPaths, select, navigate } = useExplorerStore()
  const scanning = useScanStore((s) => s.scans[entry.path]?.status === 'scanning')
  const isSelected = selectedPaths.has(entry.path)
  const Icon = getIcon(entry)
  const thumb = useThumbnail(entry.path, entry.extension)

  const sizeValue = entry.cached_size_bytes ?? entry.size_bytes
  const pct = totalDirSize > 0 && sizeValue != null
    ? Math.min(100, (sizeValue / totalDirSize) * 100)
    : null

  function handleClick(e: React.MouseEvent) {
    e.stopPropagation()
    if (e.shiftKey) {
      onShiftSelect(entry.path)
    } else {
      select(entry.path, e.ctrlKey || e.metaKey)
    }
  }

  function handleDoubleClick() {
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
        {thumb.type === 'video' && thumb.firstFrame && (
          <VideoThumbnail
            firstFrame={thumb.firstFrame}
            frames={thumb.frames}
            alt={entry.name}
            className="w-full h-full object-cover"
          />
        )}
        {(thumb.type === 'none' || (thumb.type === 'video' && !thumb.firstFrame)) && (
          <Icon
            size={iconSize}
            className={entry.is_dir ? 'text-yellow-400' : 'text-gray-400'}
          />
        )}
        {entry.is_hidden && (
          <div className="absolute inset-0 bg-black/30 rounded" />
        )}
      </div>

      {/* Nombre */}
      <span
        className={`text-xs text-center leading-tight line-clamp-2 w-full px-0.5
          ${isSelected ? 'text-white' : 'text-gray-300'}
          ${entry.is_hidden ? 'opacity-50' : ''}`}
        style={{ maxWidth: thumbnailSize + 24 }}
        title={entry.name}
      >
        {entry.name}
      </span>

      {/* Tamaño + spinner */}
      <div className="text-[10px] text-gray-500 flex items-center gap-1">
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

      {/* Barra de % en directorio */}
      {pct !== null && (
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
