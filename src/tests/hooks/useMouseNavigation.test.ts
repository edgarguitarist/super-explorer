import { describe, it, expect, beforeEach } from 'vitest'
import { renderHook } from '@testing-library/react'
import { useMouseNavigation } from '@/hooks/useMouseNavigation'
import { useExplorerStore } from '@/stores/explorerStore'

function resetStore() {
  useExplorerStore.setState({
    currentPath: 'C:\\Users\\Edgar',
    history: ['C:\\', 'C:\\Users', 'C:\\Users\\Edgar'],
    historyIndex: 2,
    selectedPaths: new Set(),
    lastSelectedPath: null,
    sortField: 'name',
    sortDirection: 'asc',
    showHidden: false,
  })
}

function fireMouseUp(button: number) {
  const event = new MouseEvent('mouseup', { button, bubbles: true })
  window.dispatchEvent(event)
}

describe('useMouseNavigation', () => {
  beforeEach(resetStore)

  it('botón 3 (lateral trasero) navega atrás', () => {
    renderHook(() => useMouseNavigation())
    expect(useExplorerStore.getState().currentPath).toBe('C:\\Users\\Edgar')
    fireMouseUp(3)
    expect(useExplorerStore.getState().currentPath).toBe('C:\\Users')
  })

  it('botón 4 (lateral delantero) navega adelante después de retroceder', () => {
    renderHook(() => useMouseNavigation())
    useExplorerStore.getState().navigateBack()
    expect(useExplorerStore.getState().currentPath).toBe('C:\\Users')
    fireMouseUp(4)
    expect(useExplorerStore.getState().currentPath).toBe('C:\\Users\\Edgar')
  })

  it('botón 3 no navega más allá del inicio del historial', () => {
    useExplorerStore.setState({ historyIndex: 0, currentPath: 'C:\\' })
    renderHook(() => useMouseNavigation())
    fireMouseUp(3)
    expect(useExplorerStore.getState().currentPath).toBe('C:\\')
    expect(useExplorerStore.getState().historyIndex).toBe(0)
  })

  it('botones 0, 1, 2 no afectan la navegación', () => {
    renderHook(() => useMouseNavigation())
    const pathBefore = useExplorerStore.getState().currentPath
    fireMouseUp(0)
    fireMouseUp(1)
    fireMouseUp(2)
    expect(useExplorerStore.getState().currentPath).toBe(pathBefore)
  })

  it('limpia el listener al desmontar', () => {
    const { unmount } = renderHook(() => useMouseNavigation())
    unmount()
    const pathBefore = useExplorerStore.getState().currentPath
    fireMouseUp(3)
    expect(useExplorerStore.getState().currentPath).toBe(pathBefore)
  })
})
