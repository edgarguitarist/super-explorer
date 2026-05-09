import { useState } from 'react'
import {
  Archive, File, FileCode, FileImage, FileSpreadsheet,
  FileText, Folder, Music, Video,
} from 'lucide-react'
import { getIconUrl } from '@/lib/file-icons'
import { cn } from '@/lib/utils'

interface FileIconProps {
  /** Extensión del archivo (sin punto), o undefined/null para carpetas. */
  ext: string | null | undefined
  isDir: boolean
  /** Tamaño en px — aplica tanto al <img> como al ícono Lucide de fallback. */
  size?: number
  className?: string
}

export function FileIcon({ ext, isDir, size = 16, className }: FileIconProps) {
  const [imgFailed, setImgFailed] = useState(false)

  if (isDir) {
    return (
      <Folder
        size={size}
        className={cn('shrink-0 text-amber-400', className)}
      />
    )
  }

  const iconUrl = ext && !imgFailed ? getIconUrl(ext) : null

  if (iconUrl) {
    return (
      <img
        src={iconUrl}
        width={size}
        height={size}
        alt=""
        aria-hidden
        draggable={false}
        className={cn('shrink-0 object-contain', className)}
        onError={() => setImgFailed(true)}
      />
    )
  }

  // Fallback: ícono Lucide según categoría
  const LucideIcon = lucideFallback(ext)
  return (
    <LucideIcon
      size={size}
      className={cn('shrink-0 text-muted-foreground/60', className)}
    />
  )
}

// ── Fallback Lucide por categoría ─────────────────────────────────────────────

const IMAGE_EXTS = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg', 'ico', 'avif', 'tiff'])
const AUDIO_EXTS = new Set(['mp3', 'wav', 'flac', 'aac', 'm4a', 'ogg', 'opus'])
const VIDEO_EXTS = new Set(['mp4', 'webm', 'mov', 'avi', 'mkv', 'wmv', 'flv'])
const ARCHIVE_EXTS = new Set(['zip', 'rar', 'gz', 'bz2', 'xz', 'tar', '7z', 'zst'])
const SHEET_EXTS = new Set(['xls', 'xlsx', 'ods', 'csv'])
const CODE_EXTS = new Set([
  'js', 'mjs', 'cjs', 'jsx', 'ts', 'mts', 'cts', 'tsx',
  'py', 'rs', 'go', 'java', 'kt', 'cs', 'c', 'cpp', 'h', 'hpp',
  'php', 'rb', 'lua', 'r', 'swift', 'dart', 'scala', 'hs', 'ml',
  'ex', 'erl', 'clj', 'lisp', 'scm', 'pl', 'cr', 'nim', 'zig',
  'sol', 'asm', 'html', 'htm', 'css', 'scss', 'sass', 'less',
  'json', 'yaml', 'yml', 'xml', 'toml', 'sql', 'graphql', 'gql',
  'vue', 'svelte', 'astro', 'sh', 'bash', 'ps1', 'bat',
])
const TEXT_EXTS = new Set(['txt', 'md', 'markdown', 'log', 'readme', 'license', 'changelog'])

function lucideFallback(ext: string | null | undefined) {
  const e = (ext ?? '').toLowerCase()
  if (IMAGE_EXTS.has(e)) return FileImage
  if (AUDIO_EXTS.has(e)) return Music
  if (VIDEO_EXTS.has(e)) return Video
  if (ARCHIVE_EXTS.has(e)) return Archive
  if (SHEET_EXTS.has(e)) return FileSpreadsheet
  if (CODE_EXTS.has(e)) return FileCode
  if (TEXT_EXTS.has(e)) return FileText
  return File
}
