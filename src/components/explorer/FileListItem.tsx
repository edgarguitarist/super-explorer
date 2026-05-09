import { useEffect, useRef } from 'react'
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
import { SizeBar } from '@/components/analytics/SizeBar'
import { formatBytes, formatDate } from '@/lib/format'
import { isPreviewable } from '@/components/explorer/PreviewModal'
import { useExplorerStore } from '@/stores/explorerStore'
import { useScanStore } from '@/stores/scanStore'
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

interface FileListItemProps {
  entry: FileEntry
  maxSize: number
  totalDirSize: number
  onShiftSelect: (path: string) => void
  onPreview: (entry: FileEntry) => void
  isRenaming?: boolean
  onRenameCommit?: (newName: string) => void
  onRenameCancel?: () => void
  style?: React.CSSProperties
}

export function FileListItem({
  entry,
  maxSize,
  totalDirSize,
  onShiftSelect,
  onPreview,
  isRenaming = false,
  onRenameCommit,
  onRenameCancel,
  style,
}: FileListItemProps) {
  const { selectedPaths, select, navigate } = useExplorerStore()
  const scanning = useScanStore((s) => s.scans[entry.path]?.status === 'scanning')
  const isSelected = selectedPaths.has(entry.path)
  const Icon = getIcon(entry)
  const inputRef = useRef<HTMLInputElement>(null)

  const sizeValue = entry.cached_size_bytes ?? entry.size_bytes
  const pct = totalDirSize > 0 && sizeValue != null
    ? Math.min(100, (sizeValue / totalDirSize) * 100)
    : null

  // Auto-foco y selección inteligente al entrar en modo rename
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

  return (
    <div
      style={style}
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
      className={`flex items-center h-9 px-3 gap-3 cursor-default select-none group transition-colors
        ${isSelected
          ? 'bg-explorer-selected border-l-2 border-blue-500'
          : 'hover:bg-explorer-hover border-l-2 border-transparent'
        }`}
    >
      {/* Checkbox + Ícono + Nombre */}
      <div className="flex items-center gap-2 flex-1 min-w-0">
        <div className="shrink-0 w-4 flex items-center justify-center">
          <input
            type="checkbox"
            checked={isSelected}
            onChange={() => select(entry.path, true)}
            onClick={(e) => e.stopPropagation()}
            className={`w-3.5 h-3.5 rounded accent-blue-500 cursor-pointer
              ${isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}
          />
        </div>
        <Icon size={16} className={`shrink-0 ${entry.is_dir ? 'text-yellow-400' : 'text-explorer-muted'}`} />

        {isRenaming ? (
          <input
            ref={inputRef}
            type="text"
            aria-label="Nuevo nombre"
            defaultValue={entry.name}
            onKeyDown={handleRenameKeyDown}
            onBlur={() => onRenameCancel?.()}
            onClick={(e) => e.stopPropagation()}
            className="flex-1 min-w-0 text-sm bg-explorer-surface border border-blue-500 rounded px-1.5 py-0.5 text-white outline-none ring-1 ring-blue-500/50"
          />
        ) : (
          <span className={`text-sm truncate ${entry.is_hidden ? 'opacity-50' : ''} ${isSelected ? 'text-white' : 'text-explorer-text'}`}>
            {entry.name}
          </span>
        )}

        {!isRenaming && entry.is_readonly && (
          <span className="text-[10px] text-explorer-muted shrink-0">RO</span>
        )}
      </div>

      {/* Columnas de metadatos — se ocultan durante rename para no distraer */}
      {!isRenaming && (
        <>
          <div className="w-16 text-xs text-explorer-muted shrink-0 uppercase">
            {entry.is_dir ? 'Carpeta' : (entry.extension ?? '—')}
          </div>
          <div className="w-20 text-xs text-right shrink-0 tabular-nums">
            {entry.is_dir ? (
              sizeValue != null ? (
                <span className="text-explorer-text/80">{formatBytes(sizeValue)}</span>
              ) : scanning ? (
                <Loader2 size={12} className="inline animate-spin text-blue-400" />
              ) : (
                <span className="text-explorer-muted">—</span>
              )
            ) : (
              <span className="text-explorer-text/80">{formatBytes(entry.size_bytes)}</span>
            )}
          </div>
          <div className="w-10 shrink-0">
            {pct !== null && (
              <div className="flex items-center gap-1">
                <div className="flex-1 h-1 rounded-full bg-explorer-border overflow-hidden">
                  <div
                    className={`h-full rounded-full ${pct > 70 ? 'bg-red-500' : pct > 40 ? 'bg-amber-500' : 'bg-blue-400'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="text-[10px] text-explorer-muted w-7 text-right tabular-nums">
                  {pct < 1 ? '<1' : Math.round(pct)}%
                </span>
              </div>
            )}
          </div>
          <div className="w-20 shrink-0">
            <SizeBar value={sizeValue} max={maxSize} />
          </div>
          <div className="w-36 text-xs text-explorer-muted shrink-0 tabular-nums">
            {formatDate(entry.modified_at)}
          </div>
        </>
      )}
    </div>
  )
}
