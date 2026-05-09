import { describe, it, expect, beforeEach, vi } from 'vitest'
import { renderHook, waitFor, act } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createElement } from 'react'
import { useBookmarks } from '@/hooks/useBookmarks'
import { invoke } from '@tauri-apps/api/core'
import type { Bookmark } from '@/types/fs'

const mockInvoke = vi.mocked(invoke)

const BOOKMARKS: Bookmark[] = [
  { id: 1, path: 'C:\\Users', label: null, created_at: 1000 },
  { id: 2, path: 'C:\\Projects', label: 'Proyectos', created_at: 2000 },
]

function makeWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return ({ children }: { children: React.ReactNode }) =>
    createElement(QueryClientProvider, { client }, children)
}

describe('useBookmarks', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('retorna bookmarks de la API', async () => {
    mockInvoke.mockResolvedValueOnce(BOOKMARKS)
    const { result } = renderHook(() => useBookmarks(), { wrapper: makeWrapper() })
    await waitFor(() => expect(result.current.bookmarks).toHaveLength(2))
    expect(result.current.bookmarks[0].path).toBe('C:\\Users')
    expect(result.current.bookmarks[1].label).toBe('Proyectos')
  })

  it('bookmarks vacíos por defecto mientras carga', () => {
    mockInvoke.mockResolvedValueOnce([])
    const { result } = renderHook(() => useBookmarks(), { wrapper: makeWrapper() })
    expect(result.current.bookmarks).toEqual([])
  })

  it('isBookmarked retorna true para path existente', async () => {
    mockInvoke.mockResolvedValueOnce(BOOKMARKS)
    const { result } = renderHook(() => useBookmarks(), { wrapper: makeWrapper() })
    await waitFor(() => expect(result.current.bookmarks).toHaveLength(2))
    expect(result.current.isBookmarked('C:\\Users')).toBe(true)
    expect(result.current.isBookmarked('C:\\NoExiste')).toBe(false)
  })

  it('addBookmark llama a invoke con el path correcto', async () => {
    mockInvoke
      .mockResolvedValueOnce(BOOKMARKS)  // list_bookmarks inicial
      .mockResolvedValueOnce(undefined)  // add_bookmark
      .mockResolvedValueOnce(BOOKMARKS)  // list_bookmarks tras invalidate

    const { result } = renderHook(() => useBookmarks(), { wrapper: makeWrapper() })
    await waitFor(() => expect(result.current.bookmarks).toHaveLength(2))

    act(() => result.current.addBookmark('C:\\NewFolder'))

    await waitFor(() =>
      expect(mockInvoke).toHaveBeenCalledWith('add_bookmark', {
        path: 'C:\\NewFolder',
        label: null,
      })
    )
  })

  it('removeBookmark llama a invoke con el path correcto', async () => {
    mockInvoke
      .mockResolvedValueOnce(BOOKMARKS)  // list_bookmarks inicial
      .mockResolvedValueOnce(undefined)  // remove_bookmark
      .mockResolvedValueOnce([BOOKMARKS[1]])  // list_bookmarks tras invalidate

    const { result } = renderHook(() => useBookmarks(), { wrapper: makeWrapper() })
    await waitFor(() => expect(result.current.bookmarks).toHaveLength(2))

    act(() => result.current.removeBookmark('C:\\Users'))

    await waitFor(() =>
      expect(mockInvoke).toHaveBeenCalledWith('remove_bookmark', { path: 'C:\\Users' })
    )
  })
})
