import { useQuery } from '@tanstack/react-query'
import { tauriApi } from '@/lib/tauri'
import { useExplorerStore } from '@/stores/explorerStore'

export function useDrives() {
  return useQuery({
    queryKey: ['drives'],
    queryFn: () => tauriApi.listDrives(),
    staleTime: 30_000,
  })
}

export function useDiskInfo() {
  const { currentPath } = useExplorerStore()
  // Extraer la letra del drive del path actual (e.g., "C:\Users" → "C:")
  const drive = currentPath.match(/^([A-Za-z]:)/)?.[1] ?? 'C:'

  return useQuery({
    queryKey: ['diskInfo', drive],
    queryFn: () => tauriApi.getDiskInfo(drive),
    staleTime: 15_000,
    enabled: !!drive,
  })
}
