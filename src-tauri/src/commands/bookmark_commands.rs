use crate::db::{self, bookmark_repo::Bookmark, DbState};
use tauri::State;

#[tauri::command]
pub fn list_bookmarks(state: State<'_, DbState>) -> Result<Vec<Bookmark>, String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;
    db::bookmark_repo::list_bookmarks(&conn)
}

#[tauri::command]
pub fn add_bookmark(
    path: String,
    label: Option<String>,
    state: State<'_, DbState>,
) -> Result<(), String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;
    db::bookmark_repo::add_bookmark(&conn, &path, label.as_deref())
}

#[tauri::command]
pub fn remove_bookmark(path: String, state: State<'_, DbState>) -> Result<(), String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;
    db::bookmark_repo::remove_bookmark(&conn, &path)
}

#[tauri::command]
pub fn is_bookmarked(path: String, state: State<'_, DbState>) -> Result<bool, String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;
    db::bookmark_repo::is_bookmarked(&conn, &path)
}
