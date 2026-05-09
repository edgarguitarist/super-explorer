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
  // ── Web ──────────────────────────────────────────────────────────────────────
  js: 'javascript', mjs: 'javascript', cjs: 'javascript',
  jsx: 'javascript',
  ts: 'typescript', mts: 'typescript', cts: 'typescript',
  tsx: 'typescript',
  html: 'html', htm: 'html',
  css: 'css',
  scss: 'scss', sass: 'scss',
  less: 'less',
  // Frameworks de componentes (Monaco destaca como HTML, suficiente)
  vue: 'html', svelte: 'html', astro: 'html',
  mdx: 'mdx',
  // Templates
  hbs: 'handlebars', handlebars: 'handlebars',
  mustache: 'handlebars',
  ejs: 'html', njk: 'html',
  twig: 'twig',
  liquid: 'liquid',
  pug: 'pug', jade: 'pug',

  // ── Datos / serialización ─────────────────────────────────────────────────
  json: 'json', jsonc: 'json',
  jsonl: 'json', ndjson: 'json',
  yaml: 'yaml', yml: 'yaml',
  toml: 'ini',
  xml: 'xml', plist: 'xml',
  svg: 'xml',
  csv: 'plaintext', tsv: 'plaintext',
  graphql: 'graphql', gql: 'graphql',
  proto: 'proto',
  sql: 'sql',
  diff: 'plaintext', patch: 'plaintext',

  // ── Documentación / texto ─────────────────────────────────────────────────
  md: 'markdown', markdown: 'markdown',
  rst: 'restructuredtext',
  tex: 'plaintext', latex: 'plaintext',
  adoc: 'plaintext', asciidoc: 'plaintext',
  txt: 'plaintext',
  log: 'plaintext', out: 'plaintext',

  // ── Subtítulos / captions ─────────────────────────────────────────────────
  srt: 'plaintext',
  vtt: 'plaintext',
  ass: 'plaintext', ssa: 'plaintext',
  sub: 'plaintext', sbv: 'plaintext',

  // ── Config / dotfiles ─────────────────────────────────────────────────────
  ini: 'ini', cfg: 'ini', conf: 'ini',
  env: 'ini', properties: 'ini',
  editorconfig: 'ini',
  gitignore: 'plaintext', dockerignore: 'plaintext',
  gitattributes: 'plaintext', gitmodules: 'ini',
  lock: 'plaintext', prisma: 'plaintext',
  gradle: 'plaintext', cmake: 'plaintext', makefile: 'plaintext',

  // ── Shell / scripts ───────────────────────────────────────────────────────
  sh: 'shell', bash: 'shell', zsh: 'shell', fish: 'shell',
  ps1: 'powershell', psm1: 'powershell', psd1: 'powershell',
  bat: 'bat', cmd: 'bat',
  vbs: 'vb',
  dockerfile: 'dockerfile',

  // ── Lenguajes compilados ──────────────────────────────────────────────────
  py: 'python', pyw: 'python',
  rs: 'rust',
  go: 'go',
  java: 'java',
  kt: 'kotlin', kts: 'kotlin',
  scala: 'scala',
  swift: 'swift',
  dart: 'dart',
  c: 'c', h: 'c',
  cpp: 'cpp', cc: 'cpp', cxx: 'cpp', hpp: 'cpp', hxx: 'cpp',
  cs: 'csharp',
  fs: 'fsharp', fsx: 'fsharp', fsi: 'fsharp',
  php: 'php',
  rb: 'ruby',
  lua: 'lua',
  r: 'r',
  clj: 'clojure', cljs: 'clojure', cljc: 'clojure',
  ex: 'elixir', exs: 'elixir',
  tcl: 'tcl',
  pl: 'plaintext', pm: 'plaintext',   // Perl — Monaco sin soporte nativo
  hs: 'plaintext',                    // Haskell
  nim: 'plaintext',
  zig: 'plaintext',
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
