import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

/** Ruta virtual de un celular conectado por MTP (`mtp:\POCO\Almacenamiento\DCIM`). */
export function isMtpPath(path: string): boolean {
  return /^mtp:/i.test(path)
}

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
