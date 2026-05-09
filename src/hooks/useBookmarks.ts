import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { tauriApi } from '@/lib/tauri'

export function useBookmarks() {
  const queryClient = useQueryClient()

  const { data: bookmarks = [] } = useQuery({
    queryKey: ['bookmarks'],
    queryFn: () => tauriApi.listBookmarks(),
    staleTime: Infinity,
  })

  const addMutation = useMutation({
    mutationFn: ({ path, label }: { path: string; label?: string }) =>
      tauriApi.addBookmark(path, label),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['bookmarks'] }),
  })

  const removeMutation = useMutation({
    mutationFn: (path: string) => tauriApi.removeBookmark(path),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['bookmarks'] }),
  })

  function isBookmarked(path: string) {
    return bookmarks.some((b) => b.path === path)
  }

  return {
    bookmarks,
    addBookmark: (path: string, label?: string) => addMutation.mutate({ path, label }),
    removeBookmark: (path: string) => removeMutation.mutate(path),
    isBookmarked,
  }
}
