import { create } from 'zustand'
import type { SortDirection, SortField } from '@/types/fs'

interface ExplorerState {
  currentPath: string
  history: string[]
  historyIndex: number
  selectedPaths: Set<string>
  lastSelectedPath: string | null
  sortField: SortField
  sortDirection: SortDirection
  showHidden: boolean

  navigate: (path: string) => void
  navigateBack: () => void
  navigateForward: () => void
  navigateUp: () => void
  select: (path: string, multi?: boolean) => void
  selectRange: (anchorPath: string, targetPath: string, orderedPaths: string[]) => void
  selectAll: (paths: string[]) => void
  setSelectedPaths: (paths: string[]) => void
  clearSelection: () => void
  setSortField: (field: SortField) => void
  setSortDirection: (dir: SortDirection) => void
  toggleSortDirection: () => void
  toggleShowHidden: () => void
}

const DEFAULT_PATH = 'C:\\'

export const useExplorerStore = create<ExplorerState>((set, get) => ({
  currentPath: DEFAULT_PATH,
  history: [DEFAULT_PATH],
  historyIndex: 0,
  selectedPaths: new Set(),
  lastSelectedPath: null,
  sortField: 'name',
  sortDirection: 'asc',
  showHidden: false,

  navigate: (path) => {
    const { history, historyIndex } = get()
    const newHistory = [...history.slice(0, historyIndex + 1), path]
    set({
      currentPath: path,
      history: newHistory,
      historyIndex: newHistory.length - 1,
      selectedPaths: new Set(),
      lastSelectedPath: null,
    })
  },

  navigateBack: () => {
    const { history, historyIndex } = get()
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1
      set({ currentPath: history[newIndex], historyIndex: newIndex, selectedPaths: new Set(), lastSelectedPath: null })
    }
  },

  navigateForward: () => {
    const { history, historyIndex } = get()
    if (historyIndex < history.length - 1) {
      const newIndex = historyIndex + 1
      set({ currentPath: history[newIndex], historyIndex: newIndex, selectedPaths: new Set(), lastSelectedPath: null })
    }
  },

  navigateUp: () => {
    const { currentPath, navigate } = get()
    const normalized = currentPath.replace(/[\\/]+$/, '')
    const lastSep = Math.max(normalized.lastIndexOf('\\'), normalized.lastIndexOf('/'))
    if (lastSep <= 1) return
    const parent = normalized.slice(0, lastSep) || normalized.charAt(0) + ':\\'
    navigate(parent)
  },

  select: (path, multi = false) => {
    if (multi) {
      set((state) => {
        const next = new Set(state.selectedPaths)
        if (next.has(path)) next.delete(path)
        else next.add(path)
        return { selectedPaths: next, lastSelectedPath: path }
      })
    } else {
      set({ selectedPaths: new Set([path]), lastSelectedPath: path })
    }
  },

  selectRange: (anchorPath, targetPath, orderedPaths) => {
    const ai = orderedPaths.indexOf(anchorPath)
    const ti = orderedPaths.indexOf(targetPath)
    if (ai === -1 || ti === -1) {
      set({ selectedPaths: new Set([targetPath]), lastSelectedPath: targetPath })
      return
    }
    const [from, to] = ai <= ti ? [ai, ti] : [ti, ai]
    const range = new Set(orderedPaths.slice(from, to + 1))
    set({ selectedPaths: range, lastSelectedPath: targetPath })
  },

  selectAll: (paths) => set({ selectedPaths: new Set(paths) }),

  setSelectedPaths: (paths) => set({ selectedPaths: new Set(paths) }),

  clearSelection: () => set({ selectedPaths: new Set(), lastSelectedPath: null }),

  setSortField: (field) => set({ sortField: field }),
  setSortDirection: (dir) => set({ sortDirection: dir }),
  toggleSortDirection: () =>
    set((s) => ({ sortDirection: s.sortDirection === 'asc' ? 'desc' : 'asc' })),
  toggleShowHidden: () => set((s) => ({ showHidden: !s.showHidden })),
}))
