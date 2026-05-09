import { convertFileSrc } from '@tauri-apps/api/core'

export const IMG_EXTS = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg', 'ico', 'avif'])
export const VIDEO_EXTS = new Set(['mp4', 'webm', 'mov', 'avi', 'mkv', 'wmv'])

export type ThumbnailState =
  | { type: 'image'; url: string }
  | { type: 'video'; url: string }
  | { type: 'none' }

export function useThumbnail(path: string, ext: string | null): ThumbnailState {
  const lext = (ext ?? '').toLowerCase()
  if (IMG_EXTS.has(lext)) return { type: 'image', url: convertFileSrc(path) }
  if (VIDEO_EXTS.has(lext)) return { type: 'video', url: convertFileSrc(path) }
  return { type: 'none' }
}
