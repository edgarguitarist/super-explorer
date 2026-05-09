# Super Explorer — Explorador de Archivos de Alto Rendimiento

## Visión del Proyecto

Explorador de archivos para Windows construido con **Tauri 2 + Rust** en el backend
y **React 18 + TypeScript + Tailwind CSS** en el frontend. Objetivo: superar al
Explorador de Windows en velocidad e información — calcular tamaño recursivo de
carpetas con paralelismo, ordenar por tamaño, y mantener una caché SQLite para
auditorías de disco rápidas.

---

## Stack Tecnológico

### Backend (Rust / Tauri 2)
| Crate | Versión | Propósito |
|---|---|---|
| tauri | 2.x | Bridge nativo Rust ↔ WebView |
| rusqlite | 0.31 | SQLite embebido para caché |
| tokio | 1.x | Runtime async |
| walkdir | 2.x | Traversal eficiente de directorios |
| rayon | 1.x | Paralelismo para cálculo de tamaños |
| notify | 6.x | Watch de cambios del filesystem |
| serde / serde_json | 1.x | Serialización de datos |
| chrono | 0.4 | Timestamps |
| tempfile | 3.x | Tests con directorios temporales |

### Frontend (React / TypeScript)
| Paquete | Versión | Propósito |
|---|---|---|
| react + react-dom | 18.x | UI principal |
| typescript | 5.x | Tipado estático |
| vite | 5.x | Bundler |
| tailwindcss | 3.x | Estilos utilitarios |
| zustand | 4.x | State management |
| @tauri-apps/api | 2.x | Llamadas al backend Rust |
| @tanstack/react-virtual | 3.x | Virtualización de listas grandes |
| @tanstack/react-query | 5.x | Cache y sincronización async |
| lucide-react | latest | Iconografía |
| recharts | 2.x | Gráficos de uso de disco |

### Testing
| Paquete | Propósito |
|---|---|
| vitest | Test runner frontend |
| @testing-library/react | Tests de componentes |
| @testing-library/user-event | Simulación de interacciones |
| cargo test + tempfile | Tests unitarios Rust |

---

## Arquitectura del Proyecto

```
super-explorer/
├── .claude/
│   ├── CLAUDE.md              ← Este archivo
│   └── settings.json
│
├── src/                       ← Frontend React
│   ├── components/
│   │   ├── layout/
│   │   │   ├── AppShell.tsx       ← Layout principal con paneles
│   │   │   ├── Sidebar.tsx        ← Panel izq.: árbol de dirs + drives
│   │   │   └── StatusBar.tsx      ← Barra inferior con info de disco
│   │   ├── explorer/
│   │   │   ├── FileList.tsx       ← Lista virtualizada (react-virtual)
│   │   │   ├── FileListItem.tsx   ← Fila: nombre, tamaño, fecha, barra
│   │   │   ├── PathBar.tsx        ← Breadcrumb navegable
│   │   │   ├── ColumnHeader.tsx   ← Headers ordenables
│   │   │   └── ContextMenu.tsx    ← Menú contextual clic derecho
│   │   ├── analytics/
│   │   │   ├── DiskUsageChart.tsx ← Treemap Recharts
│   │   │   ├── SizeBar.tsx        ← Barra % del total del disco
│   │   │   └── ScanProgress.tsx   ← Progreso del escaneo async
│   │   └── ui/
│   │       ├── Button.tsx
│   │       ├── Spinner.tsx
│   │       └── Tooltip.tsx
│   ├── stores/
│   │   ├── explorerStore.ts    ← ruta actual, selección, ordenamiento
│   │   ├── scanStore.ts        ← estado de escaneos en progreso
│   │   └── settingsStore.ts    ← preferencias persistidas
│   ├── hooks/
│   │   ├── useFileList.ts      ← Lista de archivos con react-query
│   │   ├── useFolderSize.ts    ← Tamaño con caché
│   │   ├── useKeyboard.ts      ← Navegación por teclado
│   │   └── useDiskInfo.ts      ← Drives disponibles
│   ├── types/
│   │   ├── fs.ts               ← FileEntry, FolderSizeResult, DiskInfo
│   │   └── tauri.ts            ← Tipos de respuestas de comandos
│   ├── lib/
│   │   ├── tauri.ts            ← invoke() wrappers tipados
│   │   └── format.ts           ← formatBytes, formatDate
│   ├── App.tsx
│   └── main.tsx
│
├── src-tauri/
│   ├── src/
│   │   ├── main.rs             ← Entry point Tauri
│   │   ├── lib.rs              ← Registro de comandos + setup DB
│   │   ├── commands/
│   │   │   ├── mod.rs
│   │   │   ├── fs_commands.rs  ← list_directory, get_file_info, open_file
│   │   │   ├── size_commands.rs← scan_folder_size (async + progress events)
│   │   │   └── disk_commands.rs← list_drives, get_disk_info
│   │   ├── db/
│   │   │   ├── mod.rs
│   │   │   ├── connection.rs   ← SQLite pool con Mutex
│   │   │   ├── migrations.rs   ← Schema automático al iniciar
│   │   │   └── cache_repo.rs   ← CRUD caché de tamaños
│   │   ├── models/
│   │   │   ├── mod.rs
│   │   │   ├── file_entry.rs   ← Struct FileEntry con serde
│   │   │   ├── folder_size.rs  ← Struct FolderSizeCache
│   │   │   └── disk_info.rs    ← Struct DiskInfo
│   │   └── services/
│   │       ├── mod.rs
│   │       ├── scanner.rs      ← walkdir + rayon + progress events
│   │       └── watcher.rs      ← notify para cambios en vivo
│   ├── Cargo.toml
│   └── tauri.conf.json
│
├── tests/
│   ├── components/             ← Vitest + Testing Library
│   └── stores/
├── package.json
├── vite.config.ts
├── vitest.config.ts
└── tailwind.config.js
```

---

## Esquema SQLite

```sql
-- Caché de tamaños de carpetas (invalidar si > 30 min o cambio detectado)
CREATE TABLE IF NOT EXISTS folder_size_cache (
    path        TEXT PRIMARY KEY,
    size_bytes  INTEGER NOT NULL,
    file_count  INTEGER NOT NULL,
    dir_count   INTEGER NOT NULL,
    scanned_at  INTEGER NOT NULL,
    is_complete INTEGER NOT NULL DEFAULT 0
);

-- Marcadores / favoritos del usuario
CREATE TABLE IF NOT EXISTS bookmarks (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    path       TEXT NOT NULL UNIQUE,
    label      TEXT,
    created_at INTEGER NOT NULL
);

-- Historial de rutas visitadas
CREATE TABLE IF NOT EXISTS navigation_history (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    path       TEXT NOT NULL,
    visited_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_cache_scanned_at ON folder_size_cache(scanned_at);
CREATE INDEX IF NOT EXISTS idx_history_visited  ON navigation_history(visited_at DESC);
```

---

## Comandos Tauri (Rust → Frontend via invoke)

```
list_directory(path: String)      → Vec<FileEntry>
get_file_info(path: String)       → FileEntry
list_drives()                     → Vec<DriveInfo>
get_disk_info(drive: String)      → DiskInfo
scan_folder_size(path: String)    → FolderSizeResult   ← emite scan:progress + scan:complete
get_cached_size(path: String)     → Option<FolderSizeCache>
invalidate_cache(path: String)    → ()
clear_all_cache()                 → ()
open_file(path: String)           → ()
reveal_in_explorer(path: String)  → ()
```

---

## Flujo de Escaneo de Tamaños

```
Usuario hace clic en "Escanear"
    ↓
Frontend: invoke("scan_folder_size", { path })
    ↓
Rust: revisa SQLite (< 30 min y is_complete = 1)
    ├── HIT  → retorna inmediatamente desde caché
    └── MISS → inicia walkdir en rayon thread pool
                    ↓
            Emite "scan:progress" cada 500ms
            { path, current_bytes, file_count, dir_count }
                    ↓
            Al terminar: persiste en SQLite
            Emite "scan:complete" con FolderSizeResult
                    ↓
Frontend: actualiza FileList, habilita ordenar por tamaño
```

---

## Estrategia de Testing

### Rust
- Unit tests con `#[cfg(test)]` en cada módulo
- Tests de `scanner.rs` con `tempfile` (dirs temporales)
- Tests de `cache_repo.rs` con SQLite en memoria (`:memory:`)
- Cobertura mínima: 80% en `services/` y `db/`

### Frontend
- Vitest como test runner (integrado con Vite)
- `@testing-library/react` para componentes
- Tests de stores Zustand con estado inicial/transiciones
- Tests de hooks con `renderHook`
- Mocks de invoke Tauri via `vi.mock('@tauri-apps/api/core')`

---

## Comandos de Desarrollo

```bash
# Desarrollo con hot reload
npm run tauri dev

# Solo frontend (sin Rust, útil para UI)
npm run dev

# Tests frontend
npm run test
npm run test:coverage

# Tests Rust
cd src-tauri && cargo test

# Build producción
npm run tauri build

# Lint
npm run lint
cd src-tauri && cargo clippy -- -D warnings

# Formato Rust
cd src-tauri && cargo fmt
```

---

## Iteraciones

### Iteración 1 — Scaffold + Navegación Básica  ← ACTUAL
- [x] Configurar .claude/CLAUDE.md y settings.json
- [ ] Inicializar proyecto Tauri 2 + React + TypeScript + Vite
- [ ] Configurar Tailwind CSS
- [ ] Tipos TypeScript: FileEntry, DriveInfo, DiskInfo
- [ ] Rust: list_directory, list_drives, get_disk_info
- [ ] Componentes: AppShell, Sidebar, FileList, PathBar, StatusBar
- [ ] Store: explorerStore (ruta, selección, ordenamiento, modo vista)
- [ ] Navegación doble clic en carpetas
- [ ] Ordenar por nombre / fecha / tamaño de archivo
- [ ] Tests unitarios básicos Rust + frontend

### Iteración 2 — Escaneo de Tamaños + Caché SQLite
- [ ] Setup SQLite con rusqlite en Tauri
- [ ] Migraciones automáticas al iniciar
- [ ] scan_folder_size con rayon + progress events
- [ ] Store: scanStore (progreso, resultados en vuelo)
- [ ] ScanProgress component
- [ ] Caché con invalidación por tiempo (30 min)
- [ ] Ordenar por tamaño recursivo
- [ ] SizeBar component

### Iteración 3 — Analytics + Visualización
- [ ] Treemap Recharts (top carpetas)
- [ ] Vista "top 10 más grandes"
- [ ] Histograma distribución por extensión

### Iteración 4 — UX Avanzada
- [ ] Búsqueda en tiempo real
- [ ] Menú contextual
- [ ] Bookmarks
- [ ] Historial atrás/adelante

### Iteración 5 — Pulido y Performance
- [ ] Virtualización completa con react-virtual
- [ ] Filesystem watcher con notify
- [ ] Exportar reporte CSV/JSON
- [ ] Instalador Windows .msi

---

## Convenciones de Código

### Rust
- Errores de comandos: `Result<T, String>` (Tauri lo serializa automáticamente)
- Structs con `#[derive(Debug, Serialize, Deserialize, Clone)]`
- Sin `unwrap()` en código de producción — usar `?` o `.map_err()`
- Módulos en archivos separados con `pub use` en `mod.rs`

### TypeScript/React
- Componentes en PascalCase, hooks con prefijo `use`
- Tipos centralizados en `src/types/`, nunca inline en componentes complejos
- Un store Zustand por dominio, selectors por campo para evitar re-renders
- `invoke()` siempre a través de wrappers tipados en `src/lib/tauri.ts`

### Git
- Commits en inglés: `feat:`, `fix:`, `test:`, `refactor:`, `docs:`
- Una feature por rama, PR antes de merge a main
