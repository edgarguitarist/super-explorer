import { ChevronRight, HardDrive } from 'lucide-react'
import { useExplorerStore } from '@/stores/explorerStore'

export function PathBar() {
  const { currentPath, navigate } = useExplorerStore()

  const parts = currentPath
    .replace(/\\/g, '/')
    .split('/')
    .filter(Boolean)

  function getPathAt(index: number) {
    const slice = parts.slice(0, index + 1).join('\\')
    // Asegurar trailing backslash para drive root
    return slice.length === 2 && slice[1] === ':' ? slice + '\\' : slice
  }

  return (
    <div className="flex items-center h-9 px-3 bg-explorer-surface border-b border-explorer-border gap-1 overflow-x-auto scrollbar-none">
      {parts.map((part, i) => (
        <div key={i} className="flex items-center gap-1 shrink-0">
          {i === 0 ? (
            <HardDrive size={14} className="text-explorer-muted mr-0.5" />
          ) : (
            <ChevronRight size={13} className="text-explorer-muted" />
          )}
          <button
            onClick={() => navigate(getPathAt(i))}
            className={`px-1.5 py-0.5 rounded text-sm transition-colors
              ${i === parts.length - 1
                ? 'text-explorer-text font-medium'
                : 'text-explorer-muted hover:text-explorer-text hover:bg-explorer-hover'
              }`}
          >
            {part}
          </button>
        </div>
      ))}
    </div>
  )
}
