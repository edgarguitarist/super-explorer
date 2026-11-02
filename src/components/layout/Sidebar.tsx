import { Bookmark, HardDrive, Laptop, Smartphone, Star, Trash2, X } from 'lucide-react'
import { formatBytes } from '@/lib/format'
import { isMtpPath } from '@/lib/utils'
import { useDrives } from '@/hooks/useDiskInfo'
import { useBookmarks } from '@/hooks/useBookmarks'
import { useExplorerStore } from '@/stores/explorerStore'
import { useSettingsStore } from '@/stores/settingsStore'
import { tauriApi } from '@/lib/tauri'
import type { DriveInfo } from '@/types/fs'

function DriveItem({ drive }: { drive: DriveInfo }) {
  const { currentPath, navigate } = useExplorerStore()
  const isActive = currentPath.toUpperCase().startsWith(drive.mount_point.toUpperCase())
  const isPhone = isMtpPath(drive.mount_point)
  const usedPercent = drive.total_bytes > 0
    ? (drive.used_bytes / drive.total_bytes) * 100
    : 0

  return (
    <button
      onClick={() => navigate(drive.mount_point)}
      className={`w-full flex flex-col gap-1 px-3 py-2 rounded text-left transition-colors
        ${isActive ? 'bg-explorer-selected text-explorer-text' : 'text-explorer-text/70 hover:bg-explorer-hover hover:text-explorer-text'}`}
    >
      <div className="flex items-center gap-2 min-w-0">
        {isPhone
          ? <Smartphone size={14} className={`shrink-0 ${isActive ? 'text-explorer-accent' : 'text-explorer-muted'}`} />
          : <HardDrive size={14} className={`shrink-0 ${isActive ? 'text-explorer-accent' : 'text-explorer-muted'}`} />}
        <span className="text-sm font-medium truncate" title={drive.name}>
          {isPhone ? drive.name : drive.mount_point}
        </span>
        {!isPhone && <span className="ml-auto text-xs text-explorer-muted">{drive.drive_type}</span>}
      </div>
      <div className="flex items-center gap-2 pl-5">
        <div className="flex-1 h-1 rounded-full bg-explorer-border overflow-hidden">
          <div
            className={`h-full rounded-full ${usedPercent > 85 ? 'bg-red-500' : usedPercent > 60 ? 'bg-amber-500' : 'bg-blue-500'}`}
            style={{ width: `${usedPercent}%` }}
          />
        </div>
        <span className="text-[10px] text-explorer-muted shrink-0">
          {formatBytes(drive.available_bytes)} libre
        </span>
      </div>
    </button>
  )
}

function BookmarkItem({ path, label, onRemove }: { path: string; label: string | null; onRemove: () => void }) {
  const { currentPath, navigate } = useExplorerStore()
  const isActive = currentPath === path
  const name = label ?? path.split('\\').pop() ?? path

  return (
    <div className={`group flex items-center gap-1 rounded transition-colors
      ${isActive ? 'bg-explorer-selected' : 'hover:bg-explorer-hover'}`}>
      <button
        onClick={() => navigate(path)}
        className="flex items-center gap-2 flex-1 px-3 py-1.5 text-sm text-left truncate"
        title={path}
      >
        <Star size={12} className={isActive ? 'text-yellow-400' : 'text-explorer-muted'} />
        <span className={`truncate ${isActive ? 'text-explorer-text' : 'text-explorer-text/80'}`}>{name}</span>
      </button>
      <button
        onClick={onRemove}
        className="opacity-0 group-hover:opacity-100 pr-2 text-explorer-muted hover:text-red-400 transition-opacity"
        title="Quitar de acceso rápido"
      >
        <X size={11} />
      </button>
    </div>
  )
}

export function Sidebar() {
  const { sidebarWidth } = useSettingsStore()
  const { data: drives = [], isLoading, isError } = useDrives()
  const { bookmarks, removeBookmark } = useBookmarks()

  return (
    <aside
      className="flex flex-col bg-explorer-surface border-r border-explorer-border shrink-0 overflow-y-auto"
      style={{ width: sidebarWidth }}
    >
      {/* Sección: Este equipo */}
      <div className="px-3 pt-3 pb-1">
        <div className="flex items-center gap-1.5 mb-1">
          <Laptop size={12} className="text-explorer-muted" />
          <span className="text-[10px] uppercase tracking-widest text-explorer-muted font-semibold">
            Este equipo
          </span>
        </div>

        {isLoading ? (
          <div className="px-3 py-2 text-xs text-explorer-muted animate-pulse">Cargando...</div>
        ) : isError ? (
          <div className="px-3 py-2 text-xs text-red-500/70">No disponible sin backend</div>
        ) : drives.length === 0 ? (
          <div className="px-3 py-2 text-xs text-explorer-muted">Sin drives</div>
        ) : (
          <div className="flex flex-col gap-0.5">
            {drives.map((drive) => (
              <DriveItem key={drive.mount_point} drive={drive} />
            ))}
          </div>
        )}
      </div>

      {/* Sección: Papelera de Reciclaje */}
      <div className="px-3 pt-2 pb-1">
        <button
          type="button"
          onClick={() => tauriApi.openRecycleBin().catch(() => {})}
          className="w-full flex items-center gap-2 px-3 py-1.5 rounded text-left transition-colors text-explorer-text/70 hover:bg-explorer-hover hover:text-explorer-text"
        >
          <Trash2 size={14} className="text-explorer-muted shrink-0" />
          <span className="text-sm">Papelera de reciclaje</span>
        </button>
      </div>

      {/* Sección: Acceso rápido (bookmarks del usuario) */}
      <div className="px-3 pt-3 pb-1">
        <div className="flex items-center gap-1.5 mb-1">
          <Bookmark size={12} className="text-explorer-muted" />
          <span className="text-[10px] uppercase tracking-widest text-explorer-muted font-semibold">
            Acceso rápido
          </span>
        </div>

        {bookmarks.length === 0 ? (
          <p className="px-3 py-2 text-[10px] text-explorer-muted leading-tight">
            Clic derecho sobre una carpeta para agregarla aquí
          </p>
        ) : (
          <div className="flex flex-col gap-0.5">
            {bookmarks.map((bm) => (
              <BookmarkItem
                key={bm.id}
                path={bm.path}
                label={bm.label}
                onRemove={() => removeBookmark(bm.path)}
              />
            ))}
          </div>
        )}
      </div>
    </aside>
  )
}
