import { HardDrive } from 'lucide-react'
import { formatBytes, formatPercent } from '@/lib/format'
import { useDiskInfo } from '@/hooks/useDiskInfo'
import { useExplorerStore } from '@/stores/explorerStore'
import { useFileList } from '@/hooks/useFileList'

export function StatusBar() {
  const { selectedPaths } = useExplorerStore()
  const { entries } = useFileList()
  const { data: diskInfo } = useDiskInfo()

  const selectedCount = selectedPaths.size
  const totalCount = entries.length

  return (
    <div className="flex items-center justify-between h-7 px-3 bg-explorer-surface border-t border-explorer-border text-xs text-explorer-muted shrink-0">
      <div>
        {selectedCount > 0 ? (
          <span className="text-explorer-text">
            {selectedCount} elemento{selectedCount !== 1 ? 's' : ''} seleccionado{selectedCount !== 1 ? 's' : ''}
          </span>
        ) : (
          <span>{totalCount} elemento{totalCount !== 1 ? 's' : ''}</span>
        )}
      </div>

      {diskInfo && (
        <div className="flex items-center gap-2">
          <HardDrive size={12} className="text-explorer-muted" />
          <div className="flex items-center gap-1">
            <span className="text-explorer-text/80">{formatBytes(diskInfo.available_bytes)}</span>
            <span>disponibles de</span>
            <span className="text-explorer-text/80">{formatBytes(diskInfo.total_bytes)}</span>
            <span className="text-explorer-muted">({formatPercent(diskInfo.used_percent)} usado)</span>
          </div>
          <div className="w-24 h-1.5 rounded-full bg-explorer-border overflow-hidden">
            <div
              className={`h-full rounded-full ${
                diskInfo.used_percent > 80
                  ? 'bg-red-500'
                  : diskInfo.used_percent > 60
                    ? 'bg-amber-500'
                    : 'bg-blue-500'
              }`}
              style={{ width: `${diskInfo.used_percent}%` }}
            />
          </div>
        </div>
      )}
    </div>
  )
}
