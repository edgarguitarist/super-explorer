import { useEffect } from 'react'
import { useExplorerStore } from '@/stores/explorerStore'

/**
 * Habilita los botones laterales del mouse (4 = atrás, 5 = adelante)
 * igual que el Explorador de Windows. Se registra globalmente en window.
 */
export function useMouseNavigation() {
  const { navigateBack, navigateForward } = useExplorerStore()

  useEffect(() => {
    function handleMouseUp(e: MouseEvent) {
      if (e.button === 3) { // botón lateral trasero
        e.preventDefault()
        navigateBack()
      } else if (e.button === 4) { // botón lateral delantero
        e.preventDefault()
        navigateForward()
      }
    }

    // mouseup en lugar de click para capturar antes que el browser maneje back/forward
    window.addEventListener('mouseup', handleMouseUp)
    return () => window.removeEventListener('mouseup', handleMouseUp)
  }, [navigateBack, navigateForward])
}
