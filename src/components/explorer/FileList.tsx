import { useRef, useState, useEffect, useCallback, useMemo } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import { AlertCircle, FolderOpen } from 'lucide-react'
import { ColumnHeader } from './ColumnHeader'
import { ContextMenu } from './ContextMenu'
import { FileListItem } from './FileListItem'
import { FileGridItem } from './FileGridItem'
import { PreviewModal, isPreviewable } from './PreviewModal'
import { Spinner } from '@/components/ui/Spinner'
import { useFileList } from '@/hooks/useFileList'
import { useExplorerStore } from '@/stores/explorerStore'
import { useSettingsStore } from '@/stores/settingsStore'
import type { FileEntry } from '@/types/fs'

interface ContextMenuState {
  entry: FileEntry
  x: number
  y: number
}

interface DragRect {
  left: number
  top: number
  width: number
  height: number
}

// Altura fija de cada fila en vista detalles (h-9 = 36px)
const DETAILS_ITEM_HEIGHT = 36

export function FileList() {
  const { entries, maxSize, isLoading, isError, error, refetch } = useFileList()
  const { clearSelection, selectRange, selectAll, setSelectedPaths, lastSelectedPath } = useExplorerStore()
  const { viewMode, thumbnailSize } = useSettingsStore()
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null)
  const [previewEntry, setPreviewEntry] = useState<FileEntry | null>(null)
  const [dragRect, setDragRect] = useState<DragRect | null>(null)

  const parentRef = useRef<HTMLDivElement>(null)
  // Ref para evitar que el click de fondo borre la selección después de un drag
  const suppressNextClick = useRef(false)
  const dragStartRef = useRef<{ x: number; y: number } | null>(null)

  const totalDirSize = useMemo(
    () => entries.reduce((acc, e) => acc + (e.cached_size_bytes ?? e.size_bytes ?? 0), 0),
    [entries]
  )

  const orderedPaths = useMemo(() => entries.map((e) => e.path), [entries])
  const mediaEntries = useMemo(() => entries.filter(isPreviewable), [entries])

  const handleShiftSelect = useCallback(
    (targetPath: string) => {
      selectRange(lastSelectedPath ?? targetPath, targetPath, orderedPaths)
    },
    [lastSelectedPath, orderedPaths, selectRange]
  )

  const handlePreview = useCallback((entry: FileEntry) => {
    setPreviewEntry(entry)
  }, [])

  // Ctrl+A / Escape
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'a') {
        e.preventDefault()
        selectAll(orderedPaths)
      }
      if (e.key === 'Escape') {
        if (previewEntry) setPreviewEntry(null)
        else clearSelection()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [orderedPaths, selectAll, clearSelection, previewEntry])

  // ── Rubber band selection ─────────────────────────────────────────────────────

  /**
   * En vista detalles: cálculo por índice — cubre items fuera del viewport virtualizado.
   * En vista grid: hit-test por DOM — todos los items están en el DOM.
   */
  const computeHitPaths = useCallback(
    (selLeft: number, selTop: number, selRight: number, selBottom: number): string[] => {
      const container = parentRef.current
      if (!container) return []

      if (viewMode === 'details') {
        const cr = container.getBoundingClientRect()
        const scroll = container.scrollTop
        // Convertir coords de viewport → coords dentro del contenedor con scroll
        const topInContainer = Math.max(0, selTop - cr.top) + scroll
        const bottomInContainer = Math.max(0, selBottom - cr.top) + scroll
        const startIdx = Math.max(0, Math.floor(topInContainer / DETAILS_ITEM_HEIGHT))
        const endIdx = Math.min(entries.length - 1, Math.floor(bottomInContainer / DETAILS_ITEM_HEIGHT))
        return startIdx <= endIdx
          ? entries.slice(startIdx, endIdx + 1).map((e) => e.path)
          : []
      } else {
        // Grid: todos los items están en el DOM con data-path
        const items = container.querySelectorAll<HTMLElement>('[data-path]')
        const paths: string[] = []
        items.forEach((el) => {
          const r = el.getBoundingClientRect()
          if (r.right > selLeft && r.left < selRight && r.bottom > selTop && r.top < selBottom) {
            paths.push(el.getAttribute('data-path')!)
          }
        })
        return paths
      }
    },
    [viewMode, entries]
  )

  const handleContainerMouseDown = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      // Solo botón izquierdo
      if (e.button !== 0) return
      // Si el click fue sobre un item (no el fondo), no iniciar drag
      if ((e.target as HTMLElement).closest('[data-path]')) return

      if (!e.ctrlKey && !e.metaKey) {
        clearSelection()
      }

      const startX = e.clientX
      const startY = e.clientY
      dragStartRef.current = { x: startX, y: startY }

      function onMove(ev: MouseEvent) {
        if (!dragStartRef.current) return
        const left = Math.min(dragStartRef.current.x, ev.clientX)
        const top = Math.min(dragStartRef.current.y, ev.clientY)
        const right = Math.max(dragStartRef.current.x, ev.clientX)
        const bottom = Math.max(dragStartRef.current.y, ev.clientY)

        // Umbral mínimo de 4px para activar el rectángulo visual
        if (right - left < 4 && bottom - top < 4) return

        suppressNextClick.current = true
        setDragRect({ left, top, width: right - left, height: bottom - top })
        setSelectedPaths(computeHitPaths(left, top, right, bottom))
      }

      function onUp() {
        dragStartRef.current = null
        setDragRect(null)
        window.removeEventListener('mousemove', onMove)
        window.removeEventListener('mouseup', onUp)
      }

      window.addEventListener('mousemove', onMove)
      window.addEventListener('mouseup', onUp)
    },
    [clearSelection, setSelectedPaths, computeHitPaths]
  )

  function handleBackgroundClick() {
    // Suprimir si venimos de un drag-select (evita borrar la selección al soltar)
    if (suppressNextClick.current) {
      suppressNextClick.current = false
      return
    }
    clearSelection()
    setContextMenu(null)
  }

  // ─────────────────────────────────────────────────────────────────────────────

  const virtualizer = useVirtualizer({
    count: entries.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => DETAILS_ITEM_HEIGHT,
    overscan: 15,
  })

  function handleContextMenu(e: React.MouseEvent, entry: FileEntry) {
    e.preventDefault()
    setContextMenu({ entry, x: e.clientX, y: e.clientY })
  }

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center gap-2 text-gray-500">
        <Spinner size={18} />
        <span className="text-sm">Cargando...</span>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-3 text-red-400">
        <AlertCircle size={32} />
        <p className="text-sm">{error?.message ?? 'Error desconocido'}</p>
        <button type="button" onClick={() => refetch()} className="text-xs text-blue-400 hover:underline">
          Reintentar
        </button>
      </div>
    )
  }

  if (entries.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-2 text-gray-600">
        <FolderOpen size={40} />
        <p className="text-sm">Carpeta vacía</p>
      </div>
    )
  }

  // ── Vista Grid ────────────────────────────────────────────────────────────────
  if (viewMode === 'grid') {
    return (
      <>
        {/* Rectángulo de selección por arrastre (viewport-fixed) */}
        {dragRect && (
          <div
            className="pointer-events-none fixed z-50 border border-blue-500 bg-blue-500/10"
            style={{ left: dragRect.left, top: dragRect.top, width: dragRect.width, height: dragRect.height }}
          />
        )}
        <div
          ref={parentRef}
          className="flex-1 overflow-auto p-3"
          onClick={handleBackgroundClick}
          onMouseDown={handleContainerMouseDown}
        >
          <div className="flex flex-wrap gap-2">
            {entries.map((entry) => (
              <div
                key={entry.path}
                data-path={entry.path}
                onContextMenu={(e) => handleContextMenu(e, entry)}
              >
                <FileGridItem
                  entry={entry}
                  totalDirSize={totalDirSize}
                  thumbnailSize={thumbnailSize}
                  onShiftSelect={handleShiftSelect}
                  onPreview={handlePreview}
                />
              </div>
            ))}
          </div>
          {contextMenu && (
            <ContextMenu
              entry={contextMenu.entry}
              x={contextMenu.x}
              y={contextMenu.y}
              onClose={() => setContextMenu(null)}
            />
          )}
        </div>
        {previewEntry && (
          <PreviewModal
            entry={previewEntry}
            mediaEntries={mediaEntries}
            onClose={() => setPreviewEntry(null)}
          />
        )}
      </>
    )
  }

  // ── Vista Detalles (lista virtualizada) ───────────────────────────────────────
  return (
    <>
      {/* Rectángulo de selección por arrastre (viewport-fixed) */}
      {dragRect && (
        <div
          className="pointer-events-none fixed z-50 border border-blue-500 bg-blue-500/10"
          style={{ left: dragRect.left, top: dragRect.top, width: dragRect.width, height: dragRect.height }}
        />
      )}

      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
        {/* Headers de columna */}
        <div className="flex items-center h-8 px-3 gap-3 bg-explorer-surface border-b border-explorer-border shrink-0">
          <div className="w-4 shrink-0" />
          <div className="flex-1">
            <ColumnHeader field="name" label="Nombre" />
          </div>
          <div className="w-16">
            <ColumnHeader field="type" label="Tipo" />
          </div>
          <div className="w-20 text-right">
            <ColumnHeader field="size" label="Tamaño" />
          </div>
          <div className="w-10">
            <ColumnHeader field="pct_dir" label="% Dir" className="justify-end w-full" />
          </div>
          <div className="w-20 shrink-0" />
          <div className="w-36">
            <ColumnHeader field="modified" label="Modificado" />
          </div>
        </div>

        {/* Lista virtualizada */}
        <div
          ref={parentRef}
          className="flex-1 overflow-auto"
          onClick={handleBackgroundClick}
          onMouseDown={handleContainerMouseDown}
        >
          <div style={{ height: virtualizer.getTotalSize(), position: 'relative' }}>
            {virtualizer.getVirtualItems().map((virtualItem) => {
              const entry = entries[virtualItem.index]
              return (
                <div
                  key={virtualItem.key}
                  data-path={entry.path}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: `${virtualItem.size}px`,
                    transform: `translateY(${virtualItem.start}px)`,
                  }}
                  onContextMenu={(e) => handleContextMenu(e, entry)}
                >
                  <FileListItem
                    entry={entry}
                    maxSize={maxSize}
                    totalDirSize={totalDirSize}
                    onShiftSelect={handleShiftSelect}
                    onPreview={handlePreview}
                  />
                </div>
              )
            })}
          </div>
        </div>

        {contextMenu && (
          <ContextMenu
            entry={contextMenu.entry}
            x={contextMenu.x}
            y={contextMenu.y}
            onClose={() => setContextMenu(null)}
          />
        )}
      </div>

      {previewEntry && (
        <PreviewModal
          entry={previewEntry}
          mediaEntries={mediaEntries}
          onClose={() => setPreviewEntry(null)}
        />
      )}
    </>
  )
}
