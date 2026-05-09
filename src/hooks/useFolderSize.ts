import { useCallback } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { tauriApi } from '@/lib/tauri'
import { useExplorerStore } from '@/stores/explorerStore'
import { useScanStore } from '@/stores/scanStore'

export function useFolderSize() {
  const { currentPath } = useExplorerStore()
  const { startScan, completeScan, failScan, isScanning, getResult } = useScanStore()
  const queryClient = useQueryClient()

  const scan = useCallback(
    async (path: string) => {
      if (isScanning(path)) return
      startScan(path)
      try {
        const result = await tauriApi.scanFolderSize(path)
        completeScan(result)
        await queryClient.invalidateQueries({ queryKey: ['directory', currentPath] })
      } catch (e) {
        failScan(path, String(e))
      }
    },
    [startScan, completeScan, failScan, isScanning, queryClient, currentPath]
  )

  return { scan, isScanning, getResult }
}
