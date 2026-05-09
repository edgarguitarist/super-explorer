import { create } from 'zustand'
import type { FolderSizeResult } from '@/types/fs'

interface ScanEntry {
  path: string
  status: 'scanning' | 'done' | 'error'
  result?: FolderSizeResult
  error?: string
  startedAt: number
}

interface ScanState {
  scans: Record<string, ScanEntry>

  startScan: (path: string) => void
  completeScan: (result: FolderSizeResult) => void
  failScan: (path: string, error: string) => void
  clearScan: (path: string) => void
  isScanning: (path: string) => boolean
  getResult: (path: string) => FolderSizeResult | undefined
}

export const useScanStore = create<ScanState>((set, get) => ({
  scans: {},

  startScan: (path) =>
    set((s) => ({
      scans: {
        ...s.scans,
        [path]: { path, status: 'scanning', startedAt: Date.now() },
      },
    })),

  completeScan: (result) =>
    set((s) => ({
      scans: {
        ...s.scans,
        [result.path]: {
          ...s.scans[result.path],
          status: 'done',
          result,
        },
      },
    })),

  failScan: (path, error) =>
    set((s) => ({
      scans: {
        ...s.scans,
        [path]: { ...s.scans[path], status: 'error', error },
      },
    })),

  clearScan: (path) =>
    set((s) => {
      const next = { ...s.scans }
      delete next[path]
      return { scans: next }
    }),

  isScanning: (path) => get().scans[path]?.status === 'scanning',

  getResult: (path) => get().scans[path]?.result,
}))
