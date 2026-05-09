# Super Explorer — Roadmap

## Estado actual (2026-05-08)
Todo lo de abajo marcado ✅ está terminado y con tests pasando.

---

## Fase A — Analytics y Visualización de Disco

### A1. Treemap de uso de disco *(Recharts)*
- Vista "Análisis" con treemap de las N carpetas más grandes del directorio actual
- Hover sobre un bloque muestra nombre + tamaño + % del total
- Clic navega a esa carpeta

### A2. Top 10 más grandes
- Panel o vista dedicada listando los 10 elementos más pesados del sistema/ruta
- Botón para escanear todo el drive y generar el ranking

### A3. Distribución por extensión
- Histograma / gráfico de barras (Recharts) agrupando por tipo de archivo
- Filtrar la lista actual por extensión con un clic en la barra

---

## Fase B — Reproductor Multimedia con ElevenLabs UI

> El usuario mencionó querer usar componentes de **ElevenLabs UI** (`ui.elevenlabs.io`) para audio y video. Explorar su librería de componentes antes de implementar.

### B1. Reproductor de audio en el panel de vista previa
- Reemplazar el `<audio>` nativo por el player de ElevenLabs UI
- Visualizador de waveform
- Soporte: mp3, wav, flac, aac, m4a, ogg

### B2. Reproductor de video en el panel de vista previa
- Reemplazar el `<video controls>` nativo por el player de ElevenLabs UI
- Controles de velocidad, subtítulos, fullscreen integrado
- Preview de frames en la barra de progreso (mismo sistema que la miniatura animada)

### B3. Reproductor en el modal de vista previa (doble clic)
- Mismo player pero en pantalla completa / modal grande
- Navegación entre archivos multimedia sin cerrar el player (← →)

---

## Fase C — Operaciones de Archivo

### C1. Renombrar inline
- F2 o doble clic en el nombre → input editable en la misma fila
- Enter confirma, Escape cancela
- Comando Rust: `rename_entry(old_path, new_name)`

### C2. Eliminar archivos
- Tecla Delete → confirmación (diálogo Tauri nativo)
- Enviar a la Papelera de Windows (`shell32 SHFileOperation`) — no borrado permanente
- Comando Rust: `delete_entries(paths: Vec<String>)`
- Invalidar query del directorio y caché SQLite

### C3. Crear carpeta
- Botón en toolbar o Ctrl+Shift+N
- Input inline al final de la lista
- Comando Rust: `create_directory(path)`

### C4. Copiar / Mover (drag & drop)
- Arrastrar archivos entre carpetas del árbol lateral
- Menú contextual: Copiar ruta, Copiar archivo, Pegar
- Progreso de copia para archivos grandes (eventos Tauri)

---

## Fase D — Búsqueda

### D1. Búsqueda en tiempo real dentro del directorio actual
- Input en la PathBar o toolbar, filtra la lista al escribir (sin backend)
- Resaltar el término buscado en los nombres

### D2. Búsqueda recursiva
- Comando Rust con `walkdir` filtrando por nombre/extensión
- Resultados en una "vista de búsqueda" temporal (no navega)
- Cancelable

---

## Fase E — UX y Navegación Avanzada

### E1. Navegación por teclado en la lista
- Arrow Up / Down mueve el foco entre items
- Enter abre (navega si es carpeta, preview si es multimedia)
- Home / End van al primero / último

### E2. Atajos de teclado global
- F5 → Refresh
- Alt+Enter → Propiedades
- Ctrl+C → Copiar ruta del seleccionado

### E3. Diálogo de Propiedades
- Modal con info detallada: permisos, hashes (MD5/SHA256), rutas, historial de modificaciones
- Hash calculado en Rust (async)

### E4. Múltiples paneles (split view)
- Dividir la vista principal en dos paneles de exploración
- Útil para copiar entre carpetas

---

## Fase F — Pulido y Distribución

### F1. Virtualización en vista Grid
- Actualmente el grid renderiza todos los items a la vez
- Migrar a `@tanstack/react-virtual` con layout de cuadrícula (estimateSize por fila de N columnas)

### F2. Exportar reporte
- Botón "Exportar" genera CSV o JSON con la estructura de archivos + tamaños
- Útil para auditorías de disco

### F3. Temas (claro / oscuro / system)
- Tailwind dark mode ya está implícito; agregar selector de tema
- Persistir en `settingsStore`

### F4. Instalador Windows
- `npm run tauri build` genera `.msi`
- Firma de código (opcional)
- Auto-updater con GitHub Releases

---

## Orden de prioridad sugerido para la próxima sesión

1. **B1 + B2** — Player multimedia con ElevenLabs UI (alta visibilidad, usuario lo pidió)
2. **A1** — Treemap (completa la visión de "auditoría de disco")
3. **C1 + C2 + C3** — Operaciones básicas de archivo (renombrar, eliminar, crear)
4. **D1** — Búsqueda rápida en el directorio actual
5. **E1** — Navegación por teclado (UX esencial)

---

## Tests por escribir (pendiente)
- `PreviewModal` — navegación entre frames, teclas ← → Escape
- `VideoThumbnail` — animación hover, cleanup de interval
- `useSelectedEntry` — responde a cambios de selección
- `settingsStore` — `previewPanelWidth`, `showPreviewPanel`, `togglePreviewPanel`
