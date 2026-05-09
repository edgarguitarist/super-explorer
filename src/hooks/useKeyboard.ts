import { useEffect } from 'react'
import { useExplorerStore } from '@/stores/explorerStore'

export function useKeyboard() {
  const { navigateBack, navigateForward, navigateUp } = useExplorerStore()

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement) return

      if (e.altKey && e.key === 'ArrowLeft') {
        e.preventDefault()
        navigateBack()
      } else if (e.altKey && e.key === 'ArrowRight') {
        e.preventDefault()
        navigateForward()
      } else if (e.altKey && e.key === 'ArrowUp') {
        e.preventDefault()
        navigateUp()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [navigateBack, navigateForward, navigateUp])
}
