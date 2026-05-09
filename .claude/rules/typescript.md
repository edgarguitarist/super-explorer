---
description: Reglas de TypeScript/React para el frontend de Super Explorer
---

# Reglas TypeScript — Super Explorer

## Tipos
- Todos los tipos del filesystem viven en `src/types/fs.ts`. Nunca definir interfaces inline en componentes complejos.
- Toda llamada a `invoke()` de Tauri va a través de los wrappers en `src/lib/tauri.ts`.
- Prohibido `any`. Usar `unknown` + narrowing si el tipo es dinámico.

## React
- Componentes funcionales únicamente. Sin `class`.
- Props destructuradas en la firma de la función, con tipos explícitos.
- Efectos (`useEffect`) solo para sincronizar con sistemas externos. No para derivar estado: usar `useMemo`.
- Re-renders: seleccionar solo los campos necesarios del store Zustand (no `useStore()` sin selector).

## Zustand
- Un store por dominio: `explorerStore`, `scanStore`, `settingsStore`.
- Las acciones mutadoras van dentro del store (`set`/`get`), no en los componentes.
- `persist` middleware solo en `settingsStore`.

## Performance
- Listas de más de 50 items: virtualización obligatoria con `@tanstack/react-virtual`.
- `useMemo` para cálculos derivados costosos (ordenamiento, maxSize).
- `useCallback` para handlers que se pasan a listas virtualizadas.

## Tests
- Mocks de `@tauri-apps/api/core` y `@tauri-apps/api/event` en `src/tests/setup.ts`.
- Tests de stores con reset explícito en `beforeEach`.
- Tests de componentes con `@testing-library/react` — sin snapshot tests.
