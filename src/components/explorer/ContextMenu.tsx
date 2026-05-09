import { useEffect, useRef } from 'react'
import { BookmarkPlus, BookmarkX, Copy, ExternalLink, FolderOpen, Info } from 'lucide-react'
import { tauriApi } from '@/lib/tauri'
import { useBookmarks } from '@/hooks/useBookmarks'
import type { FileEntry } from '@/types/fs'

interface ContextMenuProps {
  entry: FileEntry
  x: number
  y: number
  onClose: () => void
}

export function ContextMenu({ entry, x, y, onClose }: ContextMenuProps) {
  const ref = useRef<HTMLDivElement>(null)
  const { isBookmarked, addBookmark, removeBookmark } = useBookmarks()
  const bookmarked = isBookmarked(entry.path)

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose()
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [onClose])

  // Ajustar posición para que no se salga de pantalla
  const style: React.CSSProperties = {
    left: Math.min(x, window.innerWidth - 200),
    top: Math.min(y, window.innerHeight - 200),
  }

  async function handleOpen() {
    await tauriApi.getFileInfo(entry.path).catch(() => {})
    onClose()
  }

  async function handleReveal() {
    // Abrir el explorador de Windows en la ubicación del archivo
    const parent = entry.path.substring(0, entry.path.lastIndexOf('\\'))
    await tauriApi.getFileInfo(parent).catch(() => {})
    onClose()
  }

  function handleCopyPath() {
    navigator.clipboard.writeText(entry.path)
    onClose()
  }

  function handleToggleBookmark() {
    if (bookmarked) {
      removeBookmark(entry.path)
    } else {
      addBookmark(entry.path)
    }
    onClose()
  }

  const items = [
    {
      icon: <FolderOpen size={14} />,
      label: entry.is_dir ? 'Abrir carpeta' : 'Abrir archivo',
      action: handleOpen,
    },
    {
      icon: <ExternalLink size={14} />,
      label: 'Mostrar en Explorador',
      action: handleReveal,
    },
    { separator: true },
    {
      icon: <Copy size={14} />,
      label: 'Copiar ruta',
      action: handleCopyPath,
    },
    ...(entry.is_dir ? [
      { separator: true },
      {
        icon: bookmarked ? <BookmarkX size={14} /> : <BookmarkPlus size={14} />,
        label: bookmarked ? 'Quitar de acceso rápido' : 'Agregar a acceso rápido',
        action: handleToggleBookmark,
        highlight: !bookmarked,
      },
    ] : []),
    { separator: true },
    {
      icon: <Info size={14} />,
      label: 'Propiedades',
      action: onClose,
    },
  ]

  return (
    <div
      ref={ref}
      className="fixed z-50 min-w-[200px] bg-gray-800 border border-explorer-border rounded shadow-xl py-1 text-sm"
      style={style}
    >
      {items.map((item, i) =>
        'separator' in item ? (
          <div key={i} className="my-1 border-t border-explorer-border" />
        ) : (
          <button
            key={i}
            onClick={item.action}
            className={`w-full flex items-center gap-2.5 px-3 py-1.5 transition-colors
              ${(item as { highlight?: boolean }).highlight
                ? 'text-blue-400 hover:bg-explorer-hover hover:text-blue-300'
                : 'text-gray-300 hover:bg-explorer-hover hover:text-white'
              }`}
          >
            <span className="text-gray-400">{item.icon}</span>
            {item.label}
          </button>
        )
      )}
    </div>
  )
}
