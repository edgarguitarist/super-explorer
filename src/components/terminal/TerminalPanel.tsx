import { useEffect, useRef } from 'react'
import { Terminal } from '@xterm/xterm'
import { FitAddon } from '@xterm/addon-fit'
import { WebLinksAddon } from '@xterm/addon-web-links'
import { listen } from '@tauri-apps/api/event'
import { invoke } from '@tauri-apps/api/core'
import { useExplorerStore } from '@/stores/explorerStore'
import '@xterm/xterm/css/xterm.css'

// Tema visual que encaja con el estilo oscuro de Super Explorer
const XTERM_THEME = {
  background: '#0d0d14',
  foreground: '#d4d4d4',
  cursor: '#aeafad',
  cursorAccent: '#0d0d14',
  selectionBackground: '#264f78',
  black: '#000000',
  red: '#cd3131',
  green: '#0dbc79',
  yellow: '#e5e510',
  blue: '#2472c8',
  magenta: '#bc3fbc',
  cyan: '#11a8cd',
  white: '#e5e5e5',
  brightBlack: '#666666',
  brightRed: '#f14c4c',
  brightGreen: '#23d18b',
  brightYellow: '#f5f543',
  brightBlue: '#3b8eea',
  brightMagenta: '#d670d6',
  brightCyan: '#29b8db',
  brightWhite: '#ffffff',
}

interface TerminalPanelProps {
  height: number
}

export function TerminalPanel({ height }: TerminalPanelProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const termRef = useRef<Terminal | null>(null)
  const fitAddonRef = useRef<FitAddon | null>(null)
  const currentPath = useExplorerStore((s) => s.currentPath)

  useEffect(() => {
    if (!containerRef.current) return

    const term = new Terminal({
      fontFamily:
        "'CaskaydiaCove Nerd Font', 'MesloLGS NF', 'CaskaydiaCove NF', 'Cascadia Code NF', 'JetBrainsMono NF', Consolas, monospace",
      fontSize: 13,
      lineHeight: 1.2,
      cursorBlink: true,
      cursorStyle: 'bar',
      theme: XTERM_THEME,
      allowProposedApi: true,
      scrollback: 5000,
    })

    const fitAddon = new FitAddon()
    const webLinksAddon = new WebLinksAddon()

    term.loadAddon(fitAddon)
    term.loadAddon(webLinksAddon)
    term.open(containerRef.current)

    // Pequeño delay para que el DOM tenga dimensiones antes de fit()
    const fitTimer = setTimeout(() => {
      fitAddon.fit()
      termRef.current = term
      fitAddonRef.current = fitAddon

      // Lanzar el proceso shell en el directorio actual
      const { cols, rows } = term
      invoke('pty_spawn', { cols, rows, cwd: currentPath }).catch((err) => {
        term.write(`\r\n\x1b[31mError al iniciar terminal: ${err}\x1b[0m\r\n`)
      })
    }, 50)

    // Escuchar output de la PTY y escribirlo en el terminal
    const unlistenData = listen<string>('pty:data', (event) => {
      term.write(event.payload)
    })

    // Notificar cuando el proceso shell termina
    const unlistenExit = listen<void>('pty:exit', () => {
      term.write('\r\n\x1b[33m[Proceso terminado — pulsa cualquier tecla para nueva sesión]\x1b[0m\r\n')
    })

    // Enviar teclas/texto al proceso shell
    term.onData((data) => {
      invoke('pty_write', { data }).catch(() => {})
    })

    // Observar cambios de tamaño del contenedor y reajustar terminal
    const resizeObserver = new ResizeObserver(() => {
      if (!fitAddonRef.current || !termRef.current) return
      fitAddonRef.current.fit()
      invoke('pty_resize', {
        cols: termRef.current.cols,
        rows: termRef.current.rows,
      }).catch(() => {})
    })
    resizeObserver.observe(containerRef.current)

    return () => {
      clearTimeout(fitTimer)
      resizeObserver.disconnect()
      unlistenData.then((fn) => fn())
      unlistenExit.then((fn) => fn())
      term.dispose()
      termRef.current = null
      fitAddonRef.current = null
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Cuando la ruta cambia, hacer cd al nuevo directorio
  useEffect(() => {
    if (!termRef.current) return
    invoke('pty_write', { data: `cd "${currentPath}"\r` }).catch(() => {})
  }, [currentPath])

  return (
    <div className="flex flex-col h-full bg-[#0d0d14] overflow-hidden" style={{ height }}>
      {/* Header de la terminal */}
      <div className="flex items-center h-7 px-3 bg-explorer-surface border-b border-explorer-border shrink-0 gap-2">
        <span className="text-[11px] text-explorer-muted font-mono select-none">
          pwsh — {currentPath}
        </span>
      </div>

      {/* Contenedor xterm */}
      <div
        ref={containerRef}
        className="flex-1 overflow-hidden"
        style={{ padding: '4px 6px' }}
      />
    </div>
  )
}
