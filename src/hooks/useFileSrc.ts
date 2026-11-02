import { useQuery } from '@tanstack/react-query'
import { convertFileSrc } from '@tauri-apps/api/core'
import { tauriApi } from '@/lib/tauri'
import { isMtpPath } from '@/lib/utils'

/**
 * URL para mostrar un archivo en <img>/<video>/<audio>.
 * Los del celular se copian antes a la carpeta temporal; mientras tanto devuelve ''.
 */
export function useFileSrc(path: string | null): string {
  const mtp = path != null && isMtpPath(path)
  const { data: local } = useQuery({
    queryKey: ['mtpFetch', path],
    queryFn: () => tauriApi.mtpFetch(path as string),
    enabled: mtp,
    staleTime: Infinity,
  })
  if (!path) return ''
  if (!mtp) return convertFileSrc(path)
  return local ? convertFileSrc(local) : ''
}
