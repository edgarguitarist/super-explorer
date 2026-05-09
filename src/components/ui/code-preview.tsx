import { lazy, Suspense, useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { tauriApi } from '@/lib/tauri'
import { useSettingsStore } from '@/stores/settingsStore'

// Monaco pesa ~5 MB — carga diferida para no bloquear el arranque
const MonacoEditor = lazy(() =>
  import('@monaco-editor/react').then((m) => ({ default: m.default }))
)

// ── Mapa de extensiones → lenguaje Monaco ────────────────────────────────────

const EXT_TO_LANG: Record<string, string> = {
  // Web
  js: 'javascript', mjs: 'javascript', cjs: 'javascript',
  jsx: 'javascript',
  ts: 'typescript', mts: 'typescript', cts: 'typescript',
  tsx: 'typescript',
  html: 'html', htm: 'html',
  css: 'css',
  scss: 'scss', sass: 'scss',
  less: 'less',
  json: 'json', jsonc: 'json',
  // Markup / config
  md: 'markdown', markdown: 'markdown',
  xml: 'xml', svg: 'xml', plist: 'xml',
  yaml: 'yaml', yml: 'yaml',
  toml: 'ini',
  ini: 'ini', cfg: 'ini', conf: 'ini', env: 'ini',
  // Sistemas / shell
  sh: 'shell', bash: 'shell', zsh: 'shell',
  ps1: 'powershell', psm1: 'powershell',
  bat: 'bat', cmd: 'bat',
  dockerfile: 'dockerfile',
  // Lenguajes de programación
  py: 'python',
  rs: 'rust',
  go: 'go',
  java: 'java',
  kt: 'kotlin', kts: 'kotlin',
  swift: 'swift',
  c: 'c', h: 'c',
  cpp: 'cpp', cc: 'cpp', cxx: 'cpp', hpp: 'cpp',
  cs: 'csharp',
  php: 'php',
  rb: 'ruby',
  lua: 'lua',
  r: 'r',
  // DB / datos
  sql: 'sql',
  graphql: 'graphql', gql: 'graphql',
  csv: 'plaintext',
  // Texto plano
  txt: 'plaintext',
  log: 'plaintext',
  gitignore: 'plaintext',
  dockerignore: 'plaintext',
  editorconfig: 'ini',
}

export function extToLanguage(ext: string): string {
  return EXT_TO_LANG[ext.toLowerCase()] ?? 'plaintext'
}

export const TEXT_EXTS = new Set(Object.keys(EXT_TO_LANG))

// ── Componente principal ──────────────────────────────────────────────────────

interface CodePreviewProps {
  path: string
  ext: string
}

export function CodePreview({ path, ext }: CodePreviewProps) {
  const theme = useSettingsStore((s) => s.theme)
  const [content, setContent] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const language = extToLanguage(ext)

  useEffect(() => {
    setContent(null)
    setError(null)
    tauriApi.readTextFile(path)
      .then(setContent)
      .catch((e: unknown) => setError(String(e)))
  }, [path])

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-2 px-4 text-center">
        <p className="text-xs text-muted-foreground">{error}</p>
      </div>
    )
  }

  if (content === null) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 size={20} className="animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center h-full">
          <Loader2 size={20} className="animate-spin text-muted-foreground" />
        </div>
      }
    >
      <MonacoEditor
        height="100%"
        language={language}
        value={content}
        theme={theme === 'dark' ? 'vs-dark' : 'vs'}
        options={{
          readOnly: true,
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          fontSize: 12,
          lineHeight: 18,
          fontFamily: 'Consolas, "JetBrains Mono", monospace',
          wordWrap: 'on',
          folding: true,
          renderLineHighlight: 'none',
          scrollbar: {
            verticalScrollbarSize: 6,
            horizontalScrollbarSize: 6,
          },
          overviewRulerLanes: 0,
          hideCursorInOverviewRuler: true,
          renderWhitespace: 'none',
          guides: { indentation: false },
          contextmenu: false,
          links: false,
        }}
      />
    </Suspense>
  )
}
