use crate::db::{self, DbState};
use crate::models::{FolderSizeCache, FolderSizeResult};
use crate::services::scanner;
use tauri::{AppHandle, Emitter, State};

#[tauri::command]
pub async fn scan_folder_size(
    path: String,
    state: State<'_, DbState>,
    app: AppHandle,
) -> Result<FolderSizeResult, String> {
    if crate::services::mtp::is_mtp(&path) {
        return Err("El tamaño de carpetas no está disponible en el celular".to_string());
    }
    // Revisar caché primero
    let cached = {
        let conn = state.0.lock().map_err(|e| e.to_string())?;
        db::cache_repo::get_cached_size(&conn, &path)?
    };

    if let Some(c) = cached {
        return Ok(FolderSizeResult {
            path: c.path,
            total_bytes: c.size_bytes,
            file_count: c.file_count,
            dir_count: c.dir_count,
            duration_ms: 0,
            from_cache: true,
        });
    }

    // Ejecutar escaneo en thread pool
    let path_clone = path.clone();
    let result = tokio::task::spawn_blocking(move || scanner::scan_blocking(&path_clone))
        .await
        .map_err(|e| e.to_string())??;

    // Persistir en SQLite
    {
        let conn = state.0.lock().map_err(|e| e.to_string())?;
        db::cache_repo::save_folder_size(&conn, &result)?;
    }

    let _ = app.emit("scan:complete", &result);

    Ok(result)
}

#[tauri::command]
pub fn get_cached_size(
    path: String,
    state: State<'_, DbState>,
) -> Result<Option<FolderSizeCache>, String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;
    db::cache_repo::get_cached_size(&conn, &path)
}

#[tauri::command]
pub fn invalidate_cache(path: String, state: State<'_, DbState>) -> Result<(), String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;
    db::cache_repo::invalidate_cache(&conn, &path)
}

#[tauri::command]
pub fn clear_all_cache(state: State<'_, DbState>) -> Result<(), String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;
    db::cache_repo::clear_all_cache(&conn)
}
