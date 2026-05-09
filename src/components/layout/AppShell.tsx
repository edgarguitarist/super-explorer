import { useEffect, useRef } from 'react'
import { Toolbar } from '@/components/toolbar/Toolbar'
import { PathBar } from '@/components/explorer/PathBar'
import { FileList } from '@/components/explorer/FileList'
import { Sidebar } from './Sidebar'
import { StatusBar } from './StatusBar'
import { PreviewPanel } from './PreviewPanel'
import { TerminalPanel } from '@/components/terminal/TerminalPanel'
import { useKeyboard } from '@/hooks/useKeyboard'
import { useSettingsStore } from '@/stores/settingsStore'

export function AppShell() {
  useKeyboard()

  const theme = useSettingsStore((s) => s.theme)
  const showPreviewPanel = useSettingsStore((s) => s.showPreviewPanel)
  const previewPanelWidth = useSettingsStore((s) => s.previewPanelWidth)
  const setPreviewPanelWidth = useSettingsStore((s) => s.setPreviewPanelWidth)

  useEffect(() => {
    const root = document.documentElement
    root.classList.remove('dark', 'light')
    root.classList.add(theme)
  }, [theme])

  useEffect(() => {
    document.documentElement.style.setProperty('--panel-w', `${previewPanelWidth}px`)
  }, [previewPanelWidth])
  const showTerminalPanel = useSettingsStore((s) => s.showTerminalPanel)
  const terminalPanelHeight = useSettingsStore((s) => s.terminalPanelHeight)
  const setTerminalPanelHeight = useSettingsStore((s) => s.setTerminalPanelHeight)

  const draggingPreview = useRef(false)
  const draggingTerminal = useRef(false)

  // Resize horizontal del panel de vista previa
  function onPreviewResizeStart(e: React.MouseEvent) {
    e.preventDefault()
    draggingPreview.current = true
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'

    function onMove(ev: MouseEvent) {
      if (!draggingPreview.current) return
      const newWidth = window.innerWidth - ev.clientX
      setPreviewPanelWidth(Math.max(180, Math.min(620, newWidth)))
    }

    function onUp() {
      draggingPreview.current = false
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }

    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }

  // Resize vertical del panel de terminal (arrastrar el borde superior)
  function onTerminalResizeStart(e: React.MouseEvent) {
    e.preventDefault()
    draggingTerminal.current = true
    const startY = e.clientY
    const startHeight = terminalPanelHeight
    document.body.style.cursor = 'row-resize'
    document.body.style.userSelect = 'none'

    function onMove(ev: MouseEvent) {
      if (!draggingTerminal.current) return
      const delta = startY - ev.clientY
      setTerminalPanelHeight(Math.max(100, Math.min(600, startHeight + delta)))
    }

    function onUp() {
      draggingTerminal.current = false
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }

    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }

  return (
    <div className="flex flex-col h-screen bg-explorer-bg text-explorer-text overflow-hidden">
      <Toolbar />
      <PathBar />

      <div className="flex flex-1 overflow-hidden min-h-0">
        <Sidebar />

        {/* Área principal: file list + terminal debajo */}
        <main className="flex-1 flex flex-col overflow-hidden min-w-0">

          {/* Fila superior: FileList + PreviewPanel */}
          <div className="flex flex-1 overflow-hidden min-h-0">
            <FileList />
            {showPreviewPanel && (
              <>
                <div
                  className="w-1 shrink-0 bg-explorer-border hover:bg-blue-500 cursor-col-resize transition-colors"
                  onMouseDown={onPreviewResizeStart}
                />
                <PreviewPanel />
              </>
            )}
          </div>

          {/* Terminal panel — resize handle + panel */}
          {showTerminalPanel && (
            <>
              {/* Handle de resize vertical (arrastrar hacia arriba/abajo) */}
              <div
                className="h-1 shrink-0 bg-explorer-border hover:bg-blue-500 cursor-row-resize transition-colors"
                onMouseDown={onTerminalResizeStart}
              />
              <TerminalPanel height={terminalPanelHeight} />
            </>
          )}
        </main>
      </div>

      <StatusBar />
    </div>
  )
}
