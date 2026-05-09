import { useRef, useState, useEffect, useCallback, useMemo } from 'react'
import { useVirtualizer, type Virtualizer } from '@tanstack/react-virtual'
import { AlertCircle, FolderOpen, Trash2 } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { ColumnHeader } from './ColumnHeader'
import { ContextMenu } from './ContextMenu'
import { FileListItem } from './FileListItem'
import { FileGridItem } from './FileGridItem'
import { PreviewModal, isPreviewable } from './PreviewModal'
import { PropertiesModal } from './PropertiesModal'
import { Spinner } from '@/components/ui/Spinner'
import { useFileList } from '@/hooks/useFileList'
import { useExplorerStore } from '@/stores/explorerStore'
import { useSettingsStore } from '@/stores/settingsStore'
import { tauriApi } from '@/lib/tauri'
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

const DETAILS_ITEM_HEIGHT = 36

export function FileList() {
  const { entries, maxSize, isLoading, isError, error, refetch } = useFileList()
  const { currentPath, navigate, clearSelection, select, selectRange, selectAll, setSelectedPaths, selectedPaths, lastSelectedPath } = useExplorerStore()
  const { viewMode, thumbnailSize } = useSettingsStore()
  const queryClient = useQueryClient()

  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null)
  const [previewEntry, setPreviewEntry] = useState<FileEntry | null>(null)
  const [propertiesEntry, setPropertiesEntry] = useState<FileEntry | null>(null)
  const [deleteTargets, setDeleteTargets] = useState<string[] | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [renamingPath, setRenamingPath] = useState<string | null>(null)
  const [dragRect, setDragRect] = useState<DragRect | null>(null)

  const parentRef = useRef<HTMLDivElement>(null)
  const suppressNextClick = useRef(false)
  const dragStartRef = useRef<{ x: number; y: number } | null>(null)

  const totalDirSize = useMemo(
    () => entries.reduce((acc, e) => acc + (e.cached_size_bytes ?? e.size_bytes ?? 0), 0),
    [entries]
  )
  const orderedPaths = useMemo(() => entries.map((e) => e.path), [entries])
  const mediaEntries = useMemo(() => entries.filter(isPreviewable), [entries])

  const handleShiftSelect = useCallback(
    (targetPath: string) => selectRange(lastSelectedPath ?? targetPath, targetPath, orderedPaths),
    [lastSelectedPath, orderedPaths, selectRange]
  )
  const handlePreview = useCallback((entry: FileEntry) => setPreviewEntry(entry), [])

  // ── Refs para evitar closures obsoletas en el handler de teclado ──────────────
  const shiftAnchorRef = useRef<string | null>(null)
  // Se asigna después de declarar el virtualizer (más abajo en este componente)
  const virtualizerRef = useRef<Virtualizer<HTMLDivElement, Element> | null>(null)

  const kbRef = useRef({
    orderedPaths, lastSelectedPath, selectedPaths, entries, viewMode,
    renamingPath, previewEntry, propertiesEntry, deleteTargets,
  })
  kbRef.current = {
    orderedPaths, lastSelectedPath, selectedPaths, entries, viewMode,
    renamingPath, previewEntry, propertiesEntry, deleteTargets,
  }

  // ── Teclado global ────────────────────────────────────────────────────────────
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const active = document.activeElement
      const typing = active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement
      if (typing) return

      const {
        orderedPaths, lastSelectedPath, selectedPaths, entries, viewMode,
        renamingPath, previewEntry, propertiesEntry, deleteTargets,
      } = kbRef.current

      // Ctrl+A — seleccionar todo
      if ((e.ctrlKey || e.metaKey) && e.key === 'a') {
        e.preventDefault()
        selectAll(orderedPaths)
        return
      }

      // Escape — cerrar modales / limpiar selección
      if (e.key === 'Escape') {
        if (renamingPath) { setRenamingPath(null); return }
        if (deleteTargets) { setDeleteTargets(null); return }
        if (propertiesEntry) { setPropertiesEntry(null); return }
        if (previewEntry) { setPreviewEntry(null); return }
        clearSelection()
        shiftAnchorRef.current = null
        return
      }

      // F2 → renombrar el item seleccionado (solo si hay exactamente uno)
      if (e.key === 'F2') {
        if (selectedPaths.size === 1) {
          const [path] = selectedPaths
          setRenamingPath(path)
        }
        return
      }

      // Delete → eliminar seleccionados
      if (e.key === 'Delete' && selectedPaths.size > 0) {
        setDeleteTargets([...selectedPaths])
        return
      }

      // Enter → abrir / navegar
      if (e.key === 'Enter' && lastSelectedPath) {
        const entry = entries.find((en) => en.path === lastSelectedPath)
        if (entry) {
          if (entry.is_dir) navigate(entry.path)
          else if (isPreviewable(entry)) setPreviewEntry(entry)
        }
        return
      }

      // Flechas — navegación y selección por teclado
      const isVertical = e.key === 'ArrowDown' || e.key === 'ArrowUp'
      const isHorizontal = e.key === 'ArrowRight' || e.key === 'ArrowLeft'
      if ((isVertical || isHorizontal) && orderedPaths.length > 0) {
        e.preventDefault()

        const delta = (e.key === 'ArrowDown' || e.key === 'ArrowRight') ? 1 : -1
        const cursorPath = lastSelectedPath ?? orderedPaths[0]
        const cursorIdx = orderedPaths.indexOf(cursorPath)
        // Si no hay cursor, la primera flecha abajo va al 0, arriba va al último
        const baseIdx = cursorIdx === -1 ? (delta > 0 ? -1 : orderedPaths.length) : cursorIdx
        const nextIdx = Math.max(0, Math.min(orderedPaths.length - 1, baseIdx + delta))
        const nextPath = orderedPaths[nextIdx]

        if (e.shiftKey) {
          // Shift+flecha: extender selección desde el ancla fija
          if (shiftAnchorRef.current === null) {
            shiftAnchorRef.current = cursorPath
          }
          selectRange(shiftAnchorRef.current, nextPath, orderedPaths)
        } else {
          // Flecha simple: mover cursor, selección única
          shiftAnchorRef.current = null
          select(nextPath, false)
        }

        // Scroll al item activo
        if (viewMode === 'details') {
          virtualizerRef.current?.scrollToIndex(nextIdx, { align: 'auto' })
        } else {
          const items = parentRef.current?.querySelectorAll('[data-path]')
          for (const el of items ?? []) {
            if (el.getAttribute('data-path') === nextPath) {
              ;(el as HTMLElement).scrollIntoView({ block: 'nearest', inline: 'nearest' })
              break
            }
          }
        }
        return
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [select, selectRange, selectAll, clearSelection, navigate])

  // ── Renombrar ─────────────────────────────────────────────────────────────────
  async function handleRenameCommit(oldPath: string, newName: string) {
    setRenamingPath(null)
    try {
      await tauriApi.renameEntry(oldPath, newName)
      await queryClient.invalidateQueries({ queryKey: ['directory', currentPath] })
    } catch (err) {
      alert(`Error al renombrar: ${err}`)
    }
  }

  // ── Eliminar ──────────────────────────────────────────────────────────────────
  async function confirmDelete() {
    if (!deleteTargets) return
    setDeleteError(null)
    try {
      await tauriApi.deleteEntries(deleteTargets)
      clearSelection()
      setDeleteTargets(null)
      await queryClient.invalidateQueries({ queryKey: ['directory', currentPath] })
    } catch (err) {
      setDeleteError(String(err))
    }
  }

  // ── Nueva carpeta ─────────────────────────────────────────────────────────────
  async function handleNewFolder() {
    let name = 'Nueva carpeta'
    let counter = 2
    const existing = new Set(entries.map((e) => e.name.toLowerCase()))
    while (existing.has(name.toLowerCase())) {
      name = `Nueva carpeta (${counter++})`
    }
    const newPath = `${currentPath}\\${name}`
    try {
      await tauriApi.createDirectory(newPath)
      await queryClient.invalidateQueries({ queryKey: ['directory', currentPath] })
      // Pequeño delay para que la lista se actualice antes de iniciar rename
      setTimeout(() => setRenamingPath(newPath), 100)
    } catch (err) {
      alert(`Error al crear carpeta: ${err}`)
    }
  }

  // ── Rubber band selection ─────────────────────────────────────────────────────
  const computeHitPaths = useCallback(
    (selLeft: number, selTop: number, selRight: number, selBottom: number): string[] => {
      const container = parentRef.current
      if (!container) return []
      if (viewMode === 'details') {
        const cr = container.getBoundingClientRect()
        const scroll = container.scrollTop
        const topInContainer = Math.max(0, selTop - cr.top) + scroll
        const bottomInContainer = Math.max(0, selBottom - cr.top) + scroll
        const startIdx = Math.max(0, Math.floor(topInContainer / DETAILS_ITEM_HEIGHT))
        const endIdx = Math.min(entries.length - 1, Math.floor(bottomInContainer / DETAILS_ITEM_HEIGHT))
        return startIdx <= endIdx ? entries.slice(startIdx, endIdx + 1).map((e) => e.path) : []
      } else {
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
      if (e.button !== 0) return
      if ((e.target as HTMLElement).closest('[data-path]')) return
      if (!e.ctrlKey && !e.metaKey) clearSelection()

      const startX = e.clientX
      const startY = e.clientY
      dragStartRef.current = { x: startX, y: startY }

      function onMove(ev: MouseEvent) {
        if (!dragStartRef.current) return
        const left = Math.min(dragStartRef.current.x, ev.clientX)
        const top = Math.min(dragStartRef.current.y, ev.clientY)
        const right = Math.max(dragStartRef.current.x, ev.clientX)
        const bottom = Math.max(dragStartRef.current.y, ev.clientY)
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
    if (suppressNextClick.current) { suppressNextClick.current = false; return }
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
  virtualizerRef.current = virtualizer

  function handleContextMenu(e: React.MouseEvent, entry: FileEntry) {
    e.preventDefault()
    setContextMenu({ entry, x: e.clientX, y: e.clientY })
  }

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center gap-2 text-explorer-muted">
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
      <>
        <div className="flex-1 flex flex-col items-center justify-center gap-2 text-explorer-muted">
          <FolderOpen size={40} />
          <p className="text-sm">Carpeta vacía</p>
          <button
            type="button"
            onClick={handleNewFolder}
            className="text-xs text-blue-400 hover:underline mt-1"
          >
            Nueva carpeta
          </button>
        </div>
        {renderModals()}
      </>
    )
  }

  function renderModals() {
    return (
      <>
        {/* Modal de propiedades */}
        {propertiesEntry && (
          <PropertiesModal entry={propertiesEntry} onClose={() => setPropertiesEntry(null)} />
        )}

        {/* Diálogo de confirmación de borrado */}
        {deleteTargets && (
          <div
            className="fixed inset-0 bg-black/60 flex items-center justify-center z-50"
            onClick={() => { setDeleteTargets(null); setDeleteError(null) }}
          >
            <div
              className="bg-explorer-surface border border-explorer-border rounded-lg shadow-2xl w-[380px] p-5"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="w-9 h-9 rounded-full bg-red-500/15 flex items-center justify-center shrink-0">
                  <Trash2 size={18} className="text-red-400" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-explorer-text">Eliminar elementos</h3>
                  <p className="text-xs text-explorer-muted mt-0.5">
                    {deleteTargets.length === 1
                      ? <>¿Enviar <span className="text-explorer-text font-mono">{deleteTargets[0].split('\\').pop()}</span> a la Papelera?</>
                      : <>¿Enviar <span className="text-explorer-text font-semibold">{deleteTargets.length} elementos</span> a la Papelera?</>
                    }
                  </p>
                </div>
              </div>
              {deleteError && (
                <p className="text-xs text-red-400 mb-3 px-1">{deleteError}</p>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => { setDeleteTargets(null); setDeleteError(null) }}
                  className="px-4 py-1.5 text-xs border border-explorer-border rounded text-explorer-text/70 hover:bg-explorer-hover transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={confirmDelete}
                  className="px-4 py-1.5 text-xs bg-red-600 hover:bg-red-500 rounded text-white transition-colors font-medium"
                >
                  Enviar a Papelera
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal de vista previa multimedia */}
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

  // ── Vista Grid ────────────────────────────────────────────────────────────────
  if (viewMode === 'grid') {
    return (
      <>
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
                  isRenaming={renamingPath === entry.path}
                  onRenameCommit={(newName) => handleRenameCommit(entry.path, newName)}
                  onRenameCancel={() => setRenamingPath(null)}
                />
              </div>
            ))}
          </div>
          {contextMenu && (
            <ContextMenu
              entry={contextMenu.entry}
              selectedPaths={selectedPaths}
              x={contextMenu.x}
              y={contextMenu.y}
              onClose={() => setContextMenu(null)}
              onRename={() => setRenamingPath(contextMenu.entry.path)}
              onDelete={setDeleteTargets}
              onProperties={() => setPropertiesEntry(contextMenu.entry)}
              onNewFolder={handleNewFolder}
            />
          )}
        </div>
        {renderModals()}
      </>
    )
  }

  // ── Vista Detalles ────────────────────────────────────────────────────────────
  return (
    <>
      {dragRect && (
        <div
          className="pointer-events-none fixed z-50 border border-blue-500 bg-blue-500/10"
          style={{ left: dragRect.left, top: dragRect.top, width: dragRect.width, height: dragRect.height }}
        />
      )}

      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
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
                    isRenaming={renamingPath === entry.path}
                    onRenameCommit={(newName) => handleRenameCommit(entry.path, newName)}
                    onRenameCancel={() => setRenamingPath(null)}
                  />
                </div>
              )
            })}
          </div>
        </div>

        {contextMenu && (
          <ContextMenu
            entry={contextMenu.entry}
            selectedPaths={selectedPaths}
            x={contextMenu.x}
            y={contextMenu.y}
            onClose={() => setContextMenu(null)}
            onRename={() => setRenamingPath(contextMenu.entry.path)}
            onDelete={setDeleteTargets}
            onProperties={() => setPropertiesEntry(contextMenu.entry)}
            onNewFolder={handleNewFolder}
          />
        )}
      </div>

      {renderModals()}
    </>
  )
}
