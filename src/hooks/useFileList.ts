import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useEffect, useRef } from 'react'
import { listen } from '@tauri-apps/api/event'
import { tauriApi } from '@/lib/tauri'
import { isMtpPath } from '@/lib/utils'
import { useExplorerStore } from '@/stores/explorerStore'
import { useScanStore } from '@/stores/scanStore'
import type { FileEntry, SortDirection, SortField } from '@/types/fs'

function sortEntries(
  entries: FileEntry[],
  field: SortField,
  direction: SortDirection,
  showHidden: boolean
): FileEntry[] {
  const filtered = showHidden ? entries : entries.filter((e) => !e.is_hidden)

  const dirs = filtered.filter((e) => e.is_dir)
  const files = filtered.filter((e) => !e.is_dir)

  const compare = (a: FileEntry, b: FileEntry): number => {
    let result = 0
    switch (field) {
      case 'name':
        result = a.name.localeCompare(b.name, 'es', { sensitivity: 'base' })
        break
      case 'size':
        result = (a.cached_size_bytes ?? a.size_bytes ?? 0) - (b.cached_size_bytes ?? b.size_bytes ?? 0)
        break
      case 'cached_size':
        result = (a.cached_size_bytes ?? 0) - (b.cached_size_bytes ?? 0)
        break
      case 'modified':
        result = a.modified_at - b.modified_at
        break
      case 'type':
        result = (a.extension ?? '').localeCompare(b.extension ?? '', 'es')
        break
      case 'pct_dir':
        result = (a.cached_size_bytes ?? a.size_bytes ?? 0) - (b.cached_size_bytes ?? b.size_bytes ?? 0)
        break
    }
    return direction === 'asc' ? result : -result
  }

  return [...dirs.sort(compare), ...files.sort(compare)]
}


export function useFileList() {
  const { currentPath, sortField, sortDirection, showHidden } = useExplorerStore()
  const { startScan, completeScan, failScan } = useScanStore()
  const queryClient = useQueryClient()

  // Refs para acceder a valores actuales dentro de callbacks async sin stale closures
  const currentPathRef = useRef(currentPath)
  currentPathRef.current = currentPath

  const query = useQuery({
    queryKey: ['directory', currentPath],
    queryFn: () => tauriApi.listDirectory(currentPath),
    staleTime: Infinity, // Solo se invalida explícitamente (Refresh o cambio de archivo)
  })

  // ── Auto-scan ────────────────────────────────────────────────────────────────
  // Al cargar datos, escanea todas las carpetas sin tamaño en paralelo.
  // setQueryData actualiza la entrada individualmente — sin re-fetch adicional.
  useEffect(() => {
    // En el celular no se calculan tamaños: recorrer MTP carpeta por carpeta es muy lento.
    if (!query.data || isMtpPath(currentPath)) return

    const uncachedDirs = query.data.filter((e) => {
      if (!e.is_dir || e.cached_size_bytes != null) return false
      const status = useScanStore.getState().scans[e.path]?.status
      return status !== 'scanning' && status !== 'error'
    })

    if (!uncachedDirs.length) return

    const parentPath = currentPath

    uncachedDirs.forEach(async (entry) => {
      startScan(entry.path)
      try {
        const result = await tauriApi.scanFolderSize(entry.path)
        completeScan(result)
        queryClient.setQueryData<FileEntry[]>(['directory', parentPath], (old) =>
          old?.map((e) =>
            e.path === entry.path ? { ...e, cached_size_bytes: result.total_bytes } : e
          )
        )
      } catch (e) {
        failScan(entry.path, String(e))
      }
    })
  }, [query.data]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Filesystem watcher ───────────────────────────────────────────────────────
  // Al entrar a un directorio: inicia el watch no-recursivo.
  // Al cambiar de directorio: el anterior se reemplaza automáticamente en Rust.
  // Al desmontar: detiene el watch.
  useEffect(() => {
    if (isMtpPath(currentPath)) return
    tauriApi.watchDirectory(currentPath).catch(() => {
      // El watcher es best-effort — si falla (ej. sin permisos), se ignora silenciosamente
    })

    return () => {
      tauriApi.unwatchDirectory().catch(() => {})
    }
  }, [currentPath])

  // ── Listener de cambios del filesystem ───────────────────────────────────────
  // El watcher es NO-recursivo: solo detecta archivos/carpetas añadidos o
  // eliminados directamente en el directorio actual. Basta con recargar el listing;
  // las nuevas carpetas sin tamaño serán auto-escaneadas por el effect de arriba.
  useEffect(() => {
    const unlistenPromise = listen<string>('fs:changed', () => {
      queryClient.invalidateQueries({ queryKey: ['directory', currentPathRef.current] })
    })

    return () => {
      unlistenPromise.then((unlisten) => unlisten())
    }
  }, [queryClient])

  // ─────────────────────────────────────────────────────────────────────────────

  const entries = useMemo(() => {
    if (!query.data) return []
    return sortEntries(query.data, sortField, sortDirection, showHidden)
  }, [query.data, sortField, sortDirection, showHidden])

  const maxSize = useMemo(() => {
    if (!entries.length) return 0
    return Math.max(...entries.map((e) => e.cached_size_bytes ?? e.size_bytes ?? 0))
  }, [entries])

  return {
    entries,
    maxSize,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error as Error | null,
    refetch: query.refetch,
  }
}
