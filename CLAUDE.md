# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Super Explorer es un explorador de archivos de escritorio para Windows: **Tauri 2 + Rust**
en el backend y **React 18 + TypeScript + Vite + Tailwind (shadcn/ui)** en el frontend.
Existe documentación de diseño más detallada en `.claude/CLAUDE.md` y reglas por lenguaje
en `.claude/rules/` (`git.md`, `rust.md`, `typescript.md`); el `ROADMAP.md` describe las
fases pendientes.

> El gestor de paquetes del repo es **pnpm** (hay `pnpm-lock.yaml` y `pnpm-workspace.yaml`).
> Nota: `src-tauri/tauri.conf.json` todavía invoca `npm run dev` / `npm run build` en sus
> hooks `beforeDevCommand` / `beforeBuildCommand`.

## Comandos principales

```bash
# Instalar dependencias
pnpm install

# Desarrollo de la app completa (frontend + Rust) con hot reload
pnpm tauri dev

# Solo frontend en el navegador (sin backend Rust)
pnpm dev              # Vite en http://localhost:1420

# Build
pnpm tauri build      # bundle de escritorio (instalador Windows, etc.)
pnpm build            # solo frontend: tsc + vite build → dist/

# Tests y lint del frontend
pnpm test
pnpm test:coverage
pnpm lint

# Tests del backend Rust
cd src-tauri && cargo test
```

## Arquitectura

Frontend (React) y backend (Rust) se comunican por el puente de Tauri: el frontend
llama a comandos Rust con `invoke()` y el backend emite eventos (progreso de escaneo,
salida de la PTY, cambios del filesystem).

**Frontend** (`src/`)
- Punto de entrada: `src/main.tsx` → `src/App.tsx` (envuelve todo en
  `QueryClientProvider` de TanStack Query) → `src/components/layout/AppShell.tsx`
  (layout con Toolbar, PathBar, Sidebar, FileList, PreviewPanel, TerminalPanel y StatusBar,
  con paneles redimensionables).
- **Toda** llamada al backend pasa por los wrappers tipados en `src/lib/tauri.ts`
  (objeto `tauriApi`). No usar `invoke()` directo en componentes.
- Estado con Zustand, un store por dominio en `src/stores/`:
  `explorerStore` (ruta actual, selección, ordenamiento, modo de vista),
  `scanStore` (escaneos en progreso), `settingsStore` (preferencias persistidas con
  el middleware `persist`, clave `super-explorer-settings`: tema, ancho de paneles,
  modo de vista, tamaño de miniaturas, ajustes de video, etc.).
- Datos asíncronos con TanStack Query mediante hooks en `src/hooks/`
  (`useFileList`, `useFolderSize`, `useDiskInfo`, `useBookmarks`, `useThumbnail`,
  `useSelectedEntry`) y hooks de UX (`useKeyboard`, `useMouseNavigation`).
- Tipos compartidos centralizados en `src/types/fs.ts`
  (`FileEntry`, `FolderSizeResult`, `DriveInfo`, `DiskInfo`, `Bookmark`, `SortField`, `ViewMode`).
- Alias de imports: `@/` → `src/` (configurado en `vite.config.ts` y `vitest.config.ts`).

**Backend** (`src-tauri/src/`)
- `main.rs` delega en `lib.rs::run()`, que en `setup` inicializa la base de datos
  (`db::connection::init_db` en el `app_data_dir`), registra el `WatcherState` y el
  `PtyState`, y declara todos los comandos en `invoke_handler`.
- Comandos en `src-tauri/src/commands/` (registrados en `lib.rs`):
  - `fs_commands.rs`: `list_directory`, `get_file_info`, `read_text_file`, `open_file`,
    `reveal_in_explorer`, `delete_entries` (a Papelera vía `trash`), `rename_entry`,
    `create_directory`, `open_recycle_bin`.
  - `disk_commands.rs`: `list_drives`, `get_disk_info` (usa `sysinfo`).
  - `size_commands.rs`: `scan_folder_size` (emite `scan:progress` / `scan:complete`),
    `get_cached_size`, `invalidate_cache`, `clear_all_cache`.
  - `watch_commands.rs`: `watch_directory`, `unwatch_directory`, `invalidate_path_cache` (`notify`).
  - `bookmark_commands.rs`: `list_bookmarks`, `add_bookmark`, `remove_bookmark`, `is_bookmarked`.
  - `pty_commands.rs`: `pty_spawn`, `pty_write`, `pty_resize` (terminal con `portable-pty`).
- Servicios en `src-tauri/src/services/`: `scanner.rs` (traversal + `rayon` para tamaño
  recursivo con progreso) y `watcher.rs` (`notify`).
- Persistencia en `src-tauri/src/db/`: `connection.rs` (conexión SQLite bajo `Mutex`),
  `migrations.rs` (crea las tablas `folder_size_cache`, `bookmarks`, `navigation_history`
  al iniciar; WAL activado), `cache_repo.rs` y `bookmark_repo.rs`.
- Modelos serde en `src-tauri/src/models/`: `file_entry.rs`, `folder_size.rs`, `disk_info.rs`.

**Convenciones** (ver `.claude/rules/`)
- Rust: los comandos retornan `Result<T, String>`; nada de `unwrap()` en producción;
  rutas como `String` en la API pública; tests con `#[cfg(test)]` y `tempfile` /
  `Connection::open_in_memory()`.
- TypeScript/React: sin `any`; componentes funcionales; tipos en `src/types/`;
  `invoke()` solo vía `src/lib/tauri.ts`; selectores de Zustand por campo; listas de
  más de 50 items virtualizadas con `@tanstack/react-virtual`.
- Git: commits en inglés con Conventional Commits (`feat`, `fix`, `test`, `refactor`,
  `docs`, `chore`, `perf`), sin punto final, máx. 72 caracteres.

## Estructura del repo

```
super-explorer/
├── .claude/
│   ├── CLAUDE.md              Documentación de diseño detallada
│   ├── settings.json
│   └── rules/                 git.md, rust.md, typescript.md
├── src/                       Frontend React + TypeScript
│   ├── components/
│   │   ├── layout/            AppShell, Sidebar, StatusBar, PreviewPanel
│   │   ├── explorer/          FileList, FileListItem, FileGridItem, PathBar,
│   │   │                      ColumnHeader, ContextMenu, PreviewModal,
│   │   │                      PropertiesModal, VideoThumbnail
│   │   ├── analytics/         ScanProgress, SizeBar
│   │   ├── toolbar/           Toolbar
│   │   ├── terminal/          TerminalPanel (xterm)
│   │   ├── settings/          SettingsModal
│   │   └── ui/                Button, Spinner, Tooltip, FileIcon, VideoPlayer,
│   │                          audio-player, waveform, bar-visualizer, code-preview
│   ├── hooks/                 useFileList, useFolderSize, useDiskInfo, useKeyboard,
│   │                          useBookmarks, useThumbnail, useSelectedEntry, useMouseNavigation
│   ├── stores/                explorerStore, scanStore, settingsStore
│   ├── lib/                   tauri.ts, format.ts, utils.ts, file-icons.ts
│   ├── types/                 fs.ts
│   ├── tests/                 setup.ts + components / hooks / stores / lib
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── src-tauri/                 Backend Rust (Tauri 2)
│   ├── src/
│   │   ├── commands/          fs, disk, size, watch, bookmark, pty (+ mod.rs)
│   │   ├── db/                connection, migrations, cache_repo, bookmark_repo (+ mod.rs)
│   │   ├── models/            file_entry, folder_size, disk_info (+ mod.rs)
│   │   ├── services/          scanner, watcher (+ mod.rs)
│   │   ├── lib.rs
│   │   └── main.rs
│   ├── Cargo.toml
│   └── tauri.conf.json
├── public/
├── index.html
├── ROADMAP.md
├── components.json            Config de shadcn/ui
├── package.json
├── pnpm-lock.yaml / pnpm-workspace.yaml
├── vite.config.ts
├── vitest.config.ts
├── tailwind.config.js
├── postcss.config.js
├── tsconfig.json / tsconfig.node.json
└── .gitignore
```
