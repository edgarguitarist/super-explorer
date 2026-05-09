import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { tauriApi } from '@/lib/tauri'
import { useExplorerStore } from '@/stores/explorerStore'
import type { FileEntry } from '@/types/fs'

export function useSelectedEntry(): FileEntry | null {
  const currentPath = useExplorerStore((s) => s.currentPath)
  const lastSelectedPath = useExplorerStore((s) => s.lastSelectedPath)

  const { data: entries = [] } = useQuery({
    queryKey: ['directory', currentPath],
    queryFn: () => tauriApi.listDirectory(currentPath),
    staleTime: Infinity,
  })

  return useMemo(() => {
    if (!lastSelectedPath) return null
    return entries.find((e) => e.path === lastSelectedPath) ?? null
  }, [entries, lastSelectedPath])
}
