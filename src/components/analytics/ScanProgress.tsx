import { Spinner } from '@/components/ui/Spinner'
import { useScanStore } from '@/stores/scanStore'
import { formatBytes, formatCount, formatDuration } from '@/lib/format'

interface ScanProgressProps {
  path: string
}

export function ScanProgress({ path }: ScanProgressProps) {
  const { scans } = useScanStore()
  const scan = scans[path]

  if (!scan) return null

  if (scan.status === 'scanning') {
    return (
      <div className="flex items-center gap-2 px-3 py-1.5 bg-blue-900/20 border border-blue-800/50 rounded text-xs text-blue-300">
        <Spinner size={12} />
        <span>Calculando tamaño...</span>
      </div>
    )
  }

  if (scan.status === 'error') {
    return (
      <div className="px-3 py-1.5 bg-red-900/20 border border-red-800/50 rounded text-xs text-red-300">
        Error: {scan.error}
      </div>
    )
  }

  if (scan.status === 'done' && scan.result) {
    const r = scan.result
    return (
      <div className="flex items-center gap-3 px-3 py-1.5 bg-green-900/10 border border-green-800/30 rounded text-xs text-green-300">
        <span>{formatBytes(r.total_bytes)}</span>
        <span className="text-gray-500">·</span>
        <span>{formatCount(r.file_count)} archivos</span>
        <span className="text-gray-500">·</span>
        <span>{formatCount(r.dir_count)} carpetas</span>
        {r.from_cache && <span className="text-gray-500">(caché)</span>}
        {!r.from_cache && <span className="text-gray-500">en {formatDuration(r.duration_ms)}</span>}
      </div>
    )
  }

  return null
}
