import { X } from 'lucide-react'
import { formatBytes, formatDate } from '@/lib/format'
import type { FileEntry } from '@/types/fs'

interface PropertiesModalProps {
  entry: FileEntry
  onClose: () => void
}

export function PropertiesModal({ entry, onClose }: PropertiesModalProps) {
  const size = entry.is_dir
    ? (entry.cached_size_bytes != null ? formatBytes(entry.cached_size_bytes) : '(sin escanear)')
    : (entry.size_bytes != null ? formatBytes(entry.size_bytes) : '—')

  const type = entry.is_dir
    ? 'Carpeta'
    : entry.extension
      ? `Archivo .${entry.extension.toUpperCase()}`
      : 'Archivo'

  const rows: [string, string][] = [
    ['Nombre', entry.name],
    ['Tipo', type],
    ['Ruta', entry.path],
    ['Tamaño', size],
    ['Modificado', formatDate(entry.modified_at)],
    ['Creado', formatDate(entry.created_at)],
  ]

  const flags: string[] = []
  if (entry.is_readonly) flags.push('Solo lectura')
  if (entry.is_hidden) flags.push('Oculto')
  if (flags.length > 0) rows.push(['Atributos', flags.join(', ')])

  return (
    <div
      className="fixed inset-0 bg-black/60 flex items-center justify-center z-50"
      onClick={onClose}
    >
      <div
        className="bg-popover border border-explorer-border rounded-lg shadow-2xl w-[420px] max-h-[80vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-explorer-border shrink-0">
          <h2 className="text-sm font-semibold text-explorer-text">Propiedades — {entry.name}</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-explorer-muted hover:text-explorer-text transition-colors p-0.5 rounded"
          >
            <X size={14} />
          </button>
        </div>

        {/* Rows */}
        <div className="p-4 overflow-y-auto space-y-2.5">
          {rows.map(([label, value]) => (
            <div key={label} className="flex gap-3 text-sm">
              <span className="text-explorer-muted shrink-0 w-24 text-right leading-5">{label}</span>
              <span
                className="text-explorer-text/90 break-all font-mono text-xs leading-5 select-text"
                title={value}
              >
                {value}
              </span>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-explorer-border shrink-0 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs bg-explorer-hover hover:bg-explorer-selected border border-explorer-border rounded text-explorer-text/70 hover:text-explorer-text transition-colors"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  )
}
