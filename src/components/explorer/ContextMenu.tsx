import { useEffect, useRef } from 'react'
import {
  BookmarkPlus,
  BookmarkX,
  Copy,
  ExternalLink,
  FilePlus2,
  FolderOpen,
  FolderPlus,
  Info,
  Pencil,
  Trash2,
} from 'lucide-react'
import { tauriApi } from '@/lib/tauri'
import { useBookmarks } from '@/hooks/useBookmarks'
import type { FileEntry } from '@/types/fs'

interface ContextMenuProps {
  entry: FileEntry
  /** Paths actualmente seleccionados; si entry.path está entre ellos, las operaciones aplican a todos */
  selectedPaths: Set<string>
  x: number
  y: number
  onClose: () => void
  onRename: () => void
  onDelete: (paths: string[]) => void
  onProperties: () => void
  onNewFolder: () => void
}

type MenuItem =
  | { separator: true }
  | {
      icon: React.ReactNode
      label: string
      action: () => void
      danger?: boolean
      disabled?: boolean
    }

export function ContextMenu({
  entry,
  selectedPaths,
  x,
  y,
  onClose,
  onRename,
  onDelete,
  onProperties,
  onNewFolder,
}: ContextMenuProps) {
  const ref = useRef<HTMLDivElement>(null)
  const { isBookmarked, addBookmark, removeBookmark } = useBookmarks()
  const bookmarked = isBookmarked(entry.path)

  // Los paths que afectarán las operaciones (si el item cliqueado está seleccionado, afecta a todos)
  const operationPaths =
    selectedPaths.has(entry.path) && selectedPaths.size > 1
      ? [...selectedPaths]
      : [entry.path]

  const multiLabel =
    operationPaths.length > 1 ? ` (${operationPaths.length} elementos)` : ''

  useEffect(() => {
    function onMouseDown(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose()
    }
    // Usar setTimeout para evitar que el mismo mousedown que abrió el menú lo cierre
    const id = setTimeout(() => document.addEventListener('mousedown', onMouseDown), 0)
    return () => {
      clearTimeout(id)
      document.removeEventListener('mousedown', onMouseDown)
    }
  }, [onClose])

  // Ajustar posición para no salirse de pantalla
  const menuWidth = 220
  const menuHeight = 320
  const left = Math.min(x, window.innerWidth - menuWidth - 8)
  const top = Math.min(y, window.innerHeight - menuHeight - 8)

  async function handleOpen() {
    await tauriApi.openFile(entry.path).catch(() => {})
    onClose()
  }

  async function handleReveal() {
    await tauriApi.revealInExplorer(entry.path).catch(() => {})
    onClose()
  }

  function handleCopyPath() {
    navigator.clipboard.writeText(operationPaths.join('\n'))
    onClose()
  }

  function handleCopyName() {
    navigator.clipboard.writeText(entry.name)
    onClose()
  }

  function handleRename() {
    onClose()
    onRename()
  }

  function handleDelete() {
    onClose()
    onDelete(operationPaths)
  }

  function handleProperties() {
    onClose()
    onProperties()
  }

  function handleNewFolder() {
    onClose()
    onNewFolder()
  }

  function handleToggleBookmark() {
    if (bookmarked) removeBookmark(entry.path)
    else addBookmark(entry.path)
    onClose()
  }

  const items: MenuItem[] = [
    {
      icon: <FolderOpen size={14} />,
      label: entry.is_dir ? 'Abrir carpeta' : 'Abrir archivo',
      action: handleOpen,
      disabled: operationPaths.length > 1,
    },
    {
      icon: <ExternalLink size={14} />,
      label: 'Mostrar en Explorador',
      action: handleReveal,
      disabled: operationPaths.length > 1,
    },
    { separator: true },
    {
      icon: <Pencil size={14} />,
      label: 'Renombrar',
      action: handleRename,
      disabled: operationPaths.length > 1,
    },
    {
      icon: <Trash2 size={14} />,
      label: `Eliminar${multiLabel}`,
      action: handleDelete,
      danger: true,
    },
    { separator: true },
    {
      icon: <FolderPlus size={14} />,
      label: 'Nueva carpeta aquí',
      action: handleNewFolder,
    },
    { separator: true },
    {
      icon: <Copy size={14} />,
      label: operationPaths.length > 1 ? 'Copiar rutas' : 'Copiar ruta',
      action: handleCopyPath,
    },
    {
      icon: <FilePlus2 size={14} />,
      label: 'Copiar nombre',
      action: handleCopyName,
      disabled: operationPaths.length > 1,
    },
    ...(entry.is_dir
      ? [
          { separator: true } as MenuItem,
          {
            icon: bookmarked ? <BookmarkX size={14} /> : <BookmarkPlus size={14} />,
            label: bookmarked ? 'Quitar de acceso rápido' : 'Agregar a acceso rápido',
            action: handleToggleBookmark,
            disabled: operationPaths.length > 1,
          } as MenuItem,
        ]
      : []),
    { separator: true },
    {
      icon: <Info size={14} />,
      label: 'Propiedades',
      action: handleProperties,
      disabled: operationPaths.length > 1,
    },
  ]

  return (
    <div
      ref={ref}
      className="fixed z-50 min-w-[220px] bg-popover text-popover-foreground border border-explorer-border rounded-lg shadow-2xl py-1 text-sm overflow-hidden"
      style={{ left, top }}
    >
      {items.map((item, i) =>
        'separator' in item ? (
          <div key={i} className="my-1 border-t border-explorer-border/60" />
        ) : (
          <button
            key={i}
            type="button"
            onClick={item.disabled ? undefined : item.action}
            className={[
              'w-full flex items-center gap-2.5 px-3 py-1.5 transition-colors',
              item.disabled
                ? 'opacity-30 cursor-not-allowed text-explorer-muted'
                : item.danger
                  ? 'text-red-400 hover:bg-red-500/15 hover:text-red-300 cursor-pointer'
                  : 'text-explorer-text/80 hover:bg-explorer-hover hover:text-explorer-text cursor-pointer',
            ].join(' ')}
          >
            <span className={item.danger ? 'text-red-400' : 'text-explorer-muted'}>
              {item.icon}
            </span>
            {item.label}
          </button>
        )
      )}
    </div>
  )
}
