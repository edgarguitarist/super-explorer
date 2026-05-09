import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { ViewMode } from '@/types/fs'

export type Theme = 'dark' | 'light'

interface SettingsState {
  theme: Theme
  sidebarWidth: number
  showExtensions: boolean
  confirmDelete: boolean
  viewMode: ViewMode
  thumbnailSize: number  // px: 64 | 96 | 128 | 192
  showPreviewPanel: boolean
  previewPanelWidth: number
  showTerminalPanel: boolean
  terminalPanelHeight: number
  videoFrameCount: number   // frames a extraer por video (4-120)
  videoAnimDuration: number // ms que dura un ciclo completo de animación

  toggleTheme: () => void
  setTheme: (theme: Theme) => void
  setSidebarWidth: (w: number) => void
  toggleExtensions: () => void
  toggleConfirmDelete: () => void
  setViewMode: (mode: ViewMode) => void
  setThumbnailSize: (size: number) => void
  togglePreviewPanel: () => void
  setPreviewPanelWidth: (w: number) => void
  toggleTerminalPanel: () => void
  setTerminalPanelHeight: (h: number) => void
  setVideoFrameCount: (n: number) => void
  setVideoAnimDuration: (ms: number) => void
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      theme: 'dark',
      sidebarWidth: 220,
      showExtensions: true,
      confirmDelete: true,
      viewMode: 'details',
      thumbnailSize: 96,
      showPreviewPanel: false,
      previewPanelWidth: 300,
      showTerminalPanel: false,
      terminalPanelHeight: 220,
      videoFrameCount: 60,
      videoAnimDuration: 8000,

      toggleTheme: () => set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
      setTheme: (theme) => set({ theme }),
      setSidebarWidth: (w) => set({ sidebarWidth: w }),
      toggleExtensions: () => set((s) => ({ showExtensions: !s.showExtensions })),
      toggleConfirmDelete: () => set((s) => ({ confirmDelete: !s.confirmDelete })),
      setViewMode: (mode) => set({ viewMode: mode }),
      setThumbnailSize: (size) => set({ thumbnailSize: size }),
      togglePreviewPanel: () => set((s) => ({ showPreviewPanel: !s.showPreviewPanel })),
      setPreviewPanelWidth: (w) => set({ previewPanelWidth: w }),
      toggleTerminalPanel: () => set((s) => ({ showTerminalPanel: !s.showTerminalPanel })),
      setTerminalPanelHeight: (h) => set({ terminalPanelHeight: h }),
      setVideoFrameCount: (n) => set({ videoFrameCount: Math.max(4, Math.min(120, n)) }),
      setVideoAnimDuration: (ms) => set({ videoAnimDuration: Math.max(1000, Math.min(20000, ms)) }),
    }),
    { name: 'super-explorer-settings' }
  )
)
