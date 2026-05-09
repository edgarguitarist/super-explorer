use crate::db::{self, DbState};
use crate::services::watcher::WatcherState;
use tauri::{AppHandle, State};

#[tauri::command]
pub fn watch_directory(
    path: String,
    app: AppHandle,
    watcher: State<'_, WatcherState>,
) -> Result<(), String> {
    crate::services::watcher::start_watch(&path, app, &watcher)
}

#[tauri::command]
pub fn unwatch_directory(watcher: State<'_, WatcherState>) -> Result<(), String> {
    crate::services::watcher::stop_watch(&watcher)
}

/// Elimina del cache SQLite la entrada exacta de `path` y todas las entradas
/// que empiecen por ese prefijo (sus descendientes).
/// Usado cuando el watcher detecta un cambio: se invalida solo la rama afectada.
#[tauri::command]
pub fn invalidate_path_cache(path: String, state: State<'_, DbState>) -> Result<(), String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;
    db::cache_repo::invalidate_cache(&conn, &path)?;
    db::cache_repo::invalidate_children_cache(&conn, &path)
}
