# Super Explorer

Explorador de archivos de alto rendimiento para Windows, construido como aplicación
de escritorio con **Tauri 2**. Su objetivo es superar al Explorador de Windows en
velocidad e información: calcula el tamaño recursivo de las carpetas con paralelismo,
permite ordenar por tamaño y mantiene una caché en SQLite para auditorías de disco
rápidas. Incluye además vista previa integrada de multimedia, editor/visor de código,
y una terminal embebida.

## Funcionalidades

- **Navegación de archivos**: lista de directorios con vista de detalles y vista de
  cuadrícula (grid), breadcrumb navegable (PathBar), barra lateral con drives y
  carpetas, barra de estado con información de disco y navegación con los botones
  laterales del ratón (adelante/atrás).
- **Escaneo de tamaños**: cálculo de tamaño recursivo de carpetas con `rayon`,
  progreso en vivo mediante eventos de Tauri y caché persistente en SQLite con
  invalidación por tiempo.
- **Ordenamiento**: por nombre, tipo, fecha de modificación, tamaño de archivo,
  tamaño recursivo cacheado y porcentaje del directorio.
- **Operaciones de archivo**: renombrar, crear carpeta, eliminar (a la Papelera de
  Windows mediante `trash`), abrir con la aplicación por defecto, revelar en el
  Explorador y abrir la Papelera de reciclaje.
- **Vista previa**: panel lateral y modal de vista previa con reproductor de video
  (Artplayer), reproductor de audio con waveform, visor de imágenes, miniaturas
  animadas de video (extracción de frames) y visor/editor de código con Monaco.
- **Terminal embebida**: panel de terminal basado en xterm.js conectado a una PTY
  nativa (`portable-pty`) en el backend.
- **Marcadores (bookmarks)**: guardar rutas favoritas, persistidas en SQLite.
- **Watcher del sistema de archivos**: refresco en vivo del directorio actual y
  invalidación de caché ante cambios (`notify`).
- **Propiedades y diálogos**: modal de propiedades de archivo, modal de ajustes.
- **Temas**: claro y oscuro, persistidos en las preferencias del usuario.

## Stack tecnológico

### Frontend
- **React 18** + **TypeScript 5**
- **Vite 5** (bundler y servidor de desarrollo)
- **Tailwind CSS 3** + configuración de **shadcn/ui** (`components.json`)
- **Zustand 4** para el manejo de estado
- **TanStack Query 5** para caché y sincronización de datos asíncronos
- **TanStack Virtual 3** para virtualización de listas grandes
- **@tauri-apps/api 2** para invocar el backend Rust
- **Recharts 2** para gráficos, **lucide-react** para iconos
- **Monaco Editor** (visor/editor de código), **Artplayer** (video),
  **xterm.js** (`@xterm/xterm` + addons) para la terminal

### Backend (Tauri 2 / Rust)
- **tauri 2** (feature `protocol-asset`) — puente nativo Rust ↔ WebView
- **rusqlite 0.31** (`bundled`) — SQLite embebido para caché, marcadores e historial
- **rayon 1** — paralelismo para el cálculo de tamaños
- **walkdir** — traversal de directorios (vía el servicio scanner)
- **notify 6** — watch de cambios del sistema de archivos
- **sysinfo 0.32** — información de discos y drives
- **portable-pty 0.8** — terminal PTY nativa
- **trash 3** — envío de archivos a la Papelera de reciclaje
- **open 5** — abrir archivos con la aplicación por defecto
- **tokio 1**, **serde / serde_json 1**, **chrono 0.4**

### Testing
- **Vitest 2** + **Testing Library** (React, user-event, jest-dom) para el frontend
- **cargo test** + **tempfile** para el backend Rust

## Requisitos previos

- **Node.js** y **pnpm** (el repositorio usa `pnpm-lock.yaml`).
- **Rust** y **Cargo** (toolchain estable).
- Dependencias del sistema para desarrollo con **Tauri 2** en Windows
  (Microsoft Edge WebView2, herramientas de compilación de C++).

## Instalación

```bash
pnpm install
```

## Desarrollo

Aplicación de escritorio completa (frontend + backend Rust) con hot reload:

```bash
pnpm tauri dev
```

Solo el frontend en el navegador (sin backend Rust, útil para trabajar en la UI):

```bash
pnpm dev
```

El servidor de desarrollo de Vite se ejecuta en `http://localhost:1420`.

## Compilación

Generar el bundle de escritorio para producción (instalador de Windows, etc.):

```bash
pnpm tauri build
```

Compilar solo el frontend (type-check + build de Vite hacia `dist/`):

```bash
pnpm build
```

## Tests y calidad

```bash
# Tests del frontend
pnpm test
pnpm test:coverage

# Lint del frontend
pnpm lint

# Tests del backend Rust
cd src-tauri
cargo test
```

## Estructura del proyecto

```
super-explorer/
├── src/              Frontend React + TypeScript
│   ├── components/    layout, explorer, analytics, toolbar, terminal, settings, ui
│   ├── hooks/         useFileList, useFolderSize, useKeyboard, useBookmarks, ...
│   ├── stores/        explorerStore, scanStore, settingsStore (Zustand)
│   ├── lib/           tauri.ts (wrappers de invoke), format.ts, utils.ts
│   ├── types/         fs.ts (FileEntry, DriveInfo, DiskInfo, Bookmark, ...)
│   └── tests/         Vitest (components, hooks, stores, lib)
├── src-tauri/        Backend Rust (Tauri 2)
│   ├── src/
│   │   ├── commands/  fs, disk, size, watch, bookmark, pty
│   │   ├── db/        connection, migrations, cache_repo, bookmark_repo
│   │   ├── models/    file_entry, folder_size, disk_info
│   │   └── services/  scanner (rayon), watcher (notify)
│   ├── Cargo.toml
│   └── tauri.conf.json
├── ROADMAP.md
├── package.json
├── vite.config.ts
└── tailwind.config.js
```
