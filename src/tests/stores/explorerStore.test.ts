import { describe, it, expect, beforeEach } from 'vitest'
import { useExplorerStore } from '@/stores/explorerStore'

function getStore() {
  return useExplorerStore.getState()
}

function resetStore() {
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

describe('explorerStore', () => {
  beforeEach(resetStore)

  it('estado inicial correcto', () => {
    const s = getStore()
    expect(s.currentPath).toBe('C:\\')
    expect(s.history).toEqual(['C:\\'])
    expect(s.historyIndex).toBe(0)
    expect(s.sortDirection).toBe('asc')
  })

  it('navigate agrega entrada al historial', () => {
    getStore().navigate('C:\\Users')
    const s = getStore()
    expect(s.currentPath).toBe('C:\\Users')
    expect(s.history).toEqual(['C:\\', 'C:\\Users'])
    expect(s.historyIndex).toBe(1)
  })

  it('navigate limpia selección', () => {
    getStore().select('C:\\file.txt')
    getStore().navigate('C:\\Users')
    expect(getStore().selectedPaths.size).toBe(0)
  })

  it('navigateBack y navigateForward funcionan correctamente', () => {
    getStore().navigate('C:\\Users')
    getStore().navigate('C:\\Users\\Edgar')
    getStore().navigateBack()
    expect(getStore().currentPath).toBe('C:\\Users')
    getStore().navigateForward()
    expect(getStore().currentPath).toBe('C:\\Users\\Edgar')
  })

  it('navigateBack no va más allá del inicio', () => {
    getStore().navigateBack()
    expect(getStore().currentPath).toBe('C:\\')
    expect(getStore().historyIndex).toBe(0)
  })

  it('navigate desde medio del historial trunca el futuro', () => {
    getStore().navigate('C:\\Users')
    getStore().navigate('C:\\Windows')
    getStore().navigateBack()
    getStore().navigate('C:\\Program Files')
    const s = getStore()
    expect(s.history).toEqual(['C:\\', 'C:\\Users', 'C:\\Program Files'])
    expect(s.historyIndex).toBe(2)
  })

  it('select agrega y remueve con multi=true', () => {
    getStore().select('C:\\a.txt')
    getStore().select('C:\\b.txt', true)
    expect(getStore().selectedPaths.size).toBe(2)
    getStore().select('C:\\a.txt', true)
    expect(getStore().selectedPaths.size).toBe(1)
    expect(getStore().selectedPaths.has('C:\\b.txt')).toBe(true)
  })

  it('select sin multi reemplaza selección', () => {
    getStore().select('C:\\a.txt')
    getStore().select('C:\\b.txt')
    expect(getStore().selectedPaths.size).toBe(1)
    expect(getStore().selectedPaths.has('C:\\b.txt')).toBe(true)
  })

  it('clearSelection limpia todo', () => {
    getStore().select('C:\\a.txt')
    getStore().clearSelection()
    expect(getStore().selectedPaths.size).toBe(0)
  })

  it('toggleSortDirection alterna correctamente', () => {
    expect(getStore().sortDirection).toBe('asc')
    getStore().toggleSortDirection()
    expect(getStore().sortDirection).toBe('desc')
    getStore().toggleSortDirection()
    expect(getStore().sortDirection).toBe('asc')
  })

  it('setSortField cambia el campo', () => {
    getStore().setSortField('size')
    expect(getStore().sortField).toBe('size')
  })

  it('toggleShowHidden alterna correctamente', () => {
    expect(getStore().showHidden).toBe(false)
    getStore().toggleShowHidden()
    expect(getStore().showHidden).toBe(true)
  })
})
