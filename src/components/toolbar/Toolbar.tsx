import { useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Eye,
  EyeOff,
  LayoutGrid,
  List,
  Moon,
  PanelBottom,
  PanelRight,
  RefreshCw,
  Settings,
  Sun,
  Trash2,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Tooltip } from '@/components/ui/Tooltip'
import { SettingsModal } from '@/components/settings/SettingsModal'
import { useScanStore } from '@/stores/scanStore'
import { tauriApi } from '@/lib/tauri'
import { useExplorerStore } from '@/stores/explorerStore'
import { useSettingsStore } from '@/stores/settingsStore'
import { useQueryClient } from '@tanstack/react-query'

const THUMBNAIL_SIZES = [48, 72, 96, 128, 192]

export function Toolbar() {
  const [showSettings, setShowSettings] = useState(false)
  const {
    currentPath,
    history,
    historyIndex,
    showHidden,
    navigateBack,
    navigateForward,
    navigateUp,
    toggleShowHidden,
  } = useExplorerStore()

  const {
    theme,
    viewMode,
    thumbnailSize,
    showPreviewPanel,
    showTerminalPanel,
    setViewMode,
    setThumbnailSize,
    togglePreviewPanel,
    toggleTerminalPanel,
    toggleTheme,
  } = useSettingsStore()
  const { scans, clearScan } = useScanStore()
  const queryClient = useQueryClient()

  const canGoBack = historyIndex > 0
  const canGoForward = historyIndex < history.length - 1
  const activeScans = Object.values(scans).filter((s) => s.status === 'scanning').length

  async function handleRefresh() {
    await tauriApi.clearAllCache()
    const entries = queryClient.getQueryData<{ path: string; is_dir: boolean }[]>(['directory', currentPath]) ?? []
    entries.filter((e) => e.is_dir).forEach((e) => clearScan(e.path))
    await queryClient.invalidateQueries({ queryKey: ['directory', currentPath] })
  }

  async function handleClearCache() {
    await tauriApi.clearAllCache()
    await queryClient.invalidateQueries({ queryKey: ['directory'] })
  }

  return (
    <div className="flex items-center h-10 bg-explorer-bg border-b border-explorer-border shrink-0">
      {/* Zona scrolleable — botones principales */}
      <div className="flex items-center flex-1 min-w-0 overflow-x-auto overflow-y-hidden scrollbar-none px-2 gap-1">
        {/* Navegación */}
        <Tooltip content="Atrás (Alt+←)">
          <Button onClick={navigateBack} disabled={!canGoBack}>
            <ArrowLeft size={15} />
          </Button>
        </Tooltip>
        <Tooltip content="Adelante (Alt+→)">
          <Button onClick={navigateForward} disabled={!canGoForward}>
            <ArrowRight size={15} />
          </Button>
        </Tooltip>
        <Tooltip content="Subir directorio (Alt+↑)">
          <Button onClick={navigateUp}>
            <ArrowUp size={15} />
          </Button>
        </Tooltip>

        <div className="w-px h-5 bg-explorer-border mx-1 shrink-0" />

        <Tooltip content="Actualizar y re-escanear tamaños">
          <Button onClick={handleRefresh}>
            <RefreshCw size={14} />
          </Button>
        </Tooltip>

        <Tooltip content={showHidden ? 'Ocultar archivos ocultos' : 'Mostrar archivos ocultos'}>
          <Button onClick={toggleShowHidden} className={showHidden ? 'text-blue-400' : ''}>
            {showHidden ? <Eye size={14} /> : <EyeOff size={14} />}
          </Button>
        </Tooltip>

        <div className="w-px h-5 bg-explorer-border mx-1 shrink-0" />

        {/* Modo de vista */}
        <Tooltip content="Vista detallada">
          <Button
            onClick={() => setViewMode('details')}
            className={viewMode === 'details' ? 'text-blue-400 bg-explorer-hover' : ''}
          >
            <List size={14} />
          </Button>
        </Tooltip>
        <Tooltip content="Vista en cuadrícula">
          <Button
            onClick={() => setViewMode('grid')}
            className={viewMode === 'grid' ? 'text-blue-400 bg-explorer-hover' : ''}
          >
            <LayoutGrid size={14} />
          </Button>
        </Tooltip>

        {/* Slider de tamaño de miniaturas (solo en modo grid) */}
        {viewMode === 'grid' && (
          <div className="flex items-center gap-2 ml-1 shrink-0">
            <span className="text-[10px] text-explorer-muted">Tamaño</span>
            <input
              type="range"
              min={0}
              max={THUMBNAIL_SIZES.length - 1}
              value={THUMBNAIL_SIZES.indexOf(thumbnailSize) !== -1
                ? THUMBNAIL_SIZES.indexOf(thumbnailSize)
                : 2}
              onChange={(e) => setThumbnailSize(THUMBNAIL_SIZES[Number(e.target.value)])}
              className="w-20 h-1 accent-blue-500 cursor-pointer"
              title={`${thumbnailSize}px`}
            />
            <span className="text-[10px] text-explorer-muted w-8">{thumbnailSize}px</span>
          </div>
        )}

        <div className="w-px h-5 bg-explorer-border mx-1 shrink-0" />

        <Tooltip content="Limpiar todo el caché de tamaños">
          <Button onClick={handleClearCache} variant="ghost">
            <Trash2 size={14} />
            <span className="text-xs">Limpiar caché</span>
          </Button>
        </Tooltip>

        <div className="w-px h-5 bg-explorer-border mx-1 shrink-0" />

        <Tooltip content={showPreviewPanel ? 'Ocultar vista previa' : 'Mostrar vista previa'}>
          <Button
            onClick={togglePreviewPanel}
            className={showPreviewPanel ? 'text-blue-400 bg-explorer-hover' : ''}
          >
            <PanelRight size={14} />
          </Button>
        </Tooltip>

        <Tooltip content={showTerminalPanel ? 'Ocultar terminal' : 'Abrir terminal (directorio actual)'}>
          <Button
            onClick={toggleTerminalPanel}
            className={showTerminalPanel ? 'text-green-400 bg-explorer-hover' : ''}
          >
            <PanelBottom size={14} />
          </Button>
        </Tooltip>
      </div>

      {/* Zona fija derecha — siempre visible */}
      <div className="flex items-center gap-1.5 px-2 shrink-0 border-l border-explorer-border">
        {activeScans > 0 && (
          <div className="flex items-center gap-1.5 text-xs text-blue-400 animate-pulse">
            <RefreshCw size={12} className="animate-spin" />
            <span>{activeScans} escaneo{activeScans !== 1 ? 's' : ''}</span>
          </div>
        )}

        {/* Toggle de tema dark / light */}
        <Tooltip content={theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Cambiar tema"
            className={[
              'grid place-items-center w-7 h-7 rounded-md border transition-all duration-150',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-explorer-accent',
              theme === 'dark'
                ? 'border-explorer-border bg-explorer-hover text-amber-400 hover:bg-explorer-selected/30 hover:border-amber-400/40'
                : 'border-explorer-border bg-explorer-hover text-blue-500 hover:bg-explorer-selected hover:border-blue-400/50',
            ].join(' ')}
          >
            {theme === 'dark'
              ? <Sun size={14} strokeWidth={2} />
              : <Moon size={14} strokeWidth={2} />
            }
          </button>
        </Tooltip>

        {/* Configuración */}
        <Tooltip content="Configuración de miniaturas">
          <button
            type="button"
            onClick={() => setShowSettings(true)}
            aria-label="Configuración"
            className="grid place-items-center w-7 h-7 rounded-md border border-explorer-border bg-explorer-hover text-explorer-muted hover:text-explorer-text hover:border-explorer-text/30 transition-all duration-150"
          >
            <Settings size={14} strokeWidth={2} />
          </button>
        </Tooltip>
      </div>

      {showSettings && <SettingsModal onClose={() => setShowSettings(false)} />}
    </div>
  )
}
