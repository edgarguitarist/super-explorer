use notify::{Event, EventKind, RecommendedWatcher, RecursiveMode, Watcher};
use std::sync::Mutex;
use std::time::Duration;
use tauri::{AppHandle, Emitter};

pub struct WatcherState(pub Mutex<Option<RecommendedWatcher>>);

impl WatcherState {
    pub fn new() -> Self {
        WatcherState(Mutex::new(None))
    }
}

/// Inicia el watch recursivo de `path`. Cualquier cambio (create/modify/remove)
/// bajo ese árbol emite el evento "fs:changed" al frontend con la ruta del archivo afectado.
/// Los eventos se debouncean 600ms para absorber ráfagas (copias grandes, builds, etc.).
pub fn start_watch(path: &str, app: AppHandle, state: &WatcherState) -> Result<(), String> {
    let mut guard = state.0.lock().map_err(|e| e.to_string())?;

    // Eliminar watcher anterior (cierra su canal y termina su thread de debounce)
    *guard = None;

    let (tx, rx) = std::sync::mpsc::channel::<String>();
    let app_clone = app.clone();

    // Thread de debounce: espera 600ms de silencio y luego emite un único evento
    std::thread::spawn(move || {
        while let Ok(first) = rx.recv() {
            let mut last = first;
            while let Ok(newer) = rx.recv_timeout(Duration::from_millis(600)) {
                last = newer;
            }
            let _ = app_clone.emit("fs:changed", &last);
        }
        // rx.recv() devuelve Err cuando tx (dentro del watcher) se cierra → thread termina limpiamente
    });

    let mut watcher = notify::recommended_watcher(move |res: notify::Result<Event>| {
        if let Ok(event) = res {
            let relevant = matches!(
                event.kind,
                EventKind::Create(_) | EventKind::Modify(_) | EventKind::Remove(_)
            );
            if relevant {
                if let Some(p) = event.paths.first() {
                    let _ = tx.send(p.to_string_lossy().to_string());
                }
            }
        }
    })
    .map_err(|e| e.to_string())?;

    // No-recursivo: solo detecta cambios directos en el directorio visible
    // (archivos/carpetas añadidos o eliminados en la lista actual).
    // Recursivo causaba bucle infinito: scan → escribe SQLite en AppData (hijo del dir) → evento → scan...
    watcher
        .watch(std::path::Path::new(path), RecursiveMode::NonRecursive)
        .map_err(|e| e.to_string())?;

    *guard = Some(watcher);
    Ok(())
}

pub fn stop_watch(state: &WatcherState) -> Result<(), String> {
    let mut guard = state.0.lock().map_err(|e| e.to_string())?;
    *guard = None;
    Ok(())
}
