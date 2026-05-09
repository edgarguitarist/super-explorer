import { describe, it, expect, beforeEach } from 'vitest'
import { useExplorerStore } from '@/stores/explorerStore'

const PATHS = ['C:\\a', 'C:\\b', 'C:\\c', 'C:\\d', 'C:\\e']

function reset() {
  useExplorerStore.setState({
    currentPath: 'C:\\',
    history: ['C:\\'],
    historyIndex: 0,
    selectedPaths: new Set(),
    lastSelectedPath: null,
    sortField: 'name',
    sortDirection: 'asc',
    showHidden: false,
  })
}

describe('explorerStore — selección', () => {
  beforeEach(reset)

  describe('selectRange', () => {
    it('selecciona rango hacia adelante', () => {
      const s = useExplorerStore.getState()
      s.selectRange('C:\\a', 'C:\\c', PATHS)
      const sel = useExplorerStore.getState().selectedPaths
      expect(sel.size).toBe(3)
      expect(sel.has('C:\\a')).toBe(true)
      expect(sel.has('C:\\b')).toBe(true)
      expect(sel.has('C:\\c')).toBe(true)
    })

    it('selecciona rango hacia atrás', () => {
      const s = useExplorerStore.getState()
      s.selectRange('C:\\d', 'C:\\b', PATHS)
      const sel = useExplorerStore.getState().selectedPaths
      expect(sel.size).toBe(3)
      expect(sel.has('C:\\b')).toBe(true)
      expect(sel.has('C:\\c')).toBe(true)
      expect(sel.has('C:\\d')).toBe(true)
    })

    it('selecciona solo el target si anchor no está en la lista', () => {
      const s = useExplorerStore.getState()
      s.selectRange('C:\\noexiste', 'C:\\c', PATHS)
      const sel = useExplorerStore.getState().selectedPaths
      expect(sel.size).toBe(1)
      expect(sel.has('C:\\c')).toBe(true)
    })

    it('actualiza lastSelectedPath al target', () => {
      const s = useExplorerStore.getState()
      s.selectRange('C:\\a', 'C:\\d', PATHS)
      expect(useExplorerStore.getState().lastSelectedPath).toBe('C:\\d')
    })

    it('rango de un solo elemento', () => {
      const s = useExplorerStore.getState()
      s.selectRange('C:\\b', 'C:\\b', PATHS)
      const sel = useExplorerStore.getState().selectedPaths
      expect(sel.size).toBe(1)
      expect(sel.has('C:\\b')).toBe(true)
    })
  })

  describe('selectAll', () => {
    it('selecciona todos los paths', () => {
      const s = useExplorerStore.getState()
      s.selectAll(PATHS)
      const sel = useExplorerStore.getState().selectedPaths
      expect(sel.size).toBe(PATHS.length)
      PATHS.forEach((p) => expect(sel.has(p)).toBe(true))
    })

    it('selectAll con lista vacía limpia la selección', () => {
      const s = useExplorerStore.getState()
      s.select('C:\\a')
      s.selectAll([])
      expect(useExplorerStore.getState().selectedPaths.size).toBe(0)
    })
  })

  describe('navigate resetea lastSelectedPath', () => {
    it('lastSelectedPath es null después de navegar', () => {
      const s = useExplorerStore.getState()
      s.select('C:\\a')
      expect(useExplorerStore.getState().lastSelectedPath).toBe('C:\\a')
      s.navigate('C:\\Users')
      expect(useExplorerStore.getState().lastSelectedPath).toBeNull()
    })
  })
})
