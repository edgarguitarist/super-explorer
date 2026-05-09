# Proceso de implementación de features

## Pasos obligatorios para cada feature nuevo

### 1. Análisis
- Leer los archivos afectados antes de editar (nunca editar a ciegas)
- Identificar si necesita Rust (nuevos comandos Tauri) o solo frontend
- Verificar si ya existe infraestructura (stores, hooks, tipos) que reutilizar

### 2. Tipos primero
- Actualizar `src/types/fs.ts` con nuevos tipos antes de usarlos
- Si hay modelo Rust nuevo: crear en `src-tauri/src/models/` con `#[derive(Debug, Serialize, Deserialize, Clone)]`

### 3. Backend Rust (si aplica)
- Repositorio SQLite en `src-tauri/src/db/<nombre>_repo.rs` con tests en `#[cfg(test)]`
- Comando en `src-tauri/src/commands/<nombre>_commands.rs`
- Registrar en `commands/mod.rs` y `lib.rs`
- Wrapper tipado en `src/lib/tauri.ts`
- Correr: `cargo test` → debe pasar todo antes de continuar

### 4. Estado frontend (si aplica)
- Store Zustand en `src/stores/` — un store por dominio
- Si el dato debe persistir entre sesiones: usar `persist` middleware en `settingsStore`
- Si es estado de navegación/UI: usar `explorerStore`

### 5. Hooks
- Un hook por responsabilidad en `src/hooks/`
- Queries con react-query: `staleTime: Infinity` + invalidación explícita
- Mutations con `useMutation` + `onSuccess: () => invalidateQueries`

### 6. Componentes
- Ubicación según categoría: `layout/`, `explorer/`, `analytics/`, `toolbar/`, `ui/`
- Siempre leer el componente existente antes de modificarlo
- Props destructuradas con tipos explícitos
- Sin `any`, sin comentarios obvios

### 7. Tests frontend
- Vitest + Testing Library en `tests/`
- Mock de Tauri en `src/tests/setup.ts`
- Al menos: render sin error, interacción principal, edge case

### 8. Verificación final
```bash
npx tsc --noEmit          # 0 errores TypeScript
cargo test                 # todos los tests Rust pasan
npm run test -- --run      # todos los tests frontend pasan
```

## Patrones clave del proyecto

### Datos del filesystem → SQLite → react-query
```
Rust scan → SQLite cache → list_directory retorna cached_size_bytes → 
react-query queryData → setQueryData (sin re-fetch) → auto-scan por useEffect
```

### Eventos Tauri → Frontend
```
notify (watcher) → emit("fs:changed") → listen() en useFileList → invalidateQueries
```

### Modo de vista y preferencias
```
settingsStore (persist localStorage) → viewMode, thumbnailSize, sidebarWidth
explorerStore (en memoria) → currentPath, selectedPaths, sortField, history
```

### Selección
```
click → select(path)                    # selección simple
Ctrl+click → select(path, multi=true)   # toggle individual
Shift+click → selectRange(anchor, target, orderedPaths)  # rango
Ctrl+A → selectAll(paths)               # todos
Escape → clearSelection()
```
