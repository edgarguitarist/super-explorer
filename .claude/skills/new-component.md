---
description: Crear un nuevo componente React siguiendo los patrones del proyecto
---

# Skill: Nuevo Componente React

## Pasos para crear un componente

### 1. Decidir la ubicación
```
src/components/
  layout/     → AppShell, Sidebar, StatusBar, paneles estructurales
  explorer/   → Lista de archivos, PathBar, ColumnHeader, ContextMenu
  analytics/  → Gráficos, barras de tamaño, progreso de escaneo
  toolbar/    → Botones de acción, barra de búsqueda
  ui/         → Componentes base reutilizables (Button, Spinner, Tooltip)
```

### 2. Estructura del archivo
```typescript
// src/components/[categoria]/MiComponente.tsx

import { useState } from 'react'
// imports de lucide-react
// imports de otros componentes
// imports de hooks y stores
// imports de tipos

interface MiComponenteProps {
  // props tipadas explícitamente
}

export function MiComponente({ prop1, prop2 }: MiComponenteProps) {
  // hooks primero
  // lógica derivada con useMemo/useCallback
  // handlers
  // render
  return (
    <div className="...tailwind...">
      {/* contenido */}
    </div>
  )
}
```

### 3. Reglas de estilo Tailwind
- Colores: `explorer-bg`, `explorer-surface`, `explorer-hover`, `explorer-border`
- Texto: `text-gray-100` (primario), `text-gray-400` (secundario), `text-gray-600` (muted)
- Acento: `blue-500`, `blue-400`
- Hover: siempre `transition-colors`

### 4. Test del componente
```typescript
// src/tests/components/MiComponente.test.tsx
import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { MiComponente } from '@/components/categoria/MiComponente'

describe('MiComponente', () => {
  it('renders correctly', () => {
    render(<MiComponente />)
    // assertions...
  })
})
```
