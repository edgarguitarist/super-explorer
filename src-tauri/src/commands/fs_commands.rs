use crate::db::connection::DbState;
use crate::models::FileEntry;
use crate::services::mtp;
use rusqlite::Connection;
use std::fs;
use tauri::State;

#[cfg(target_os = "windows")]
use std::os::windows::fs::MetadataExt;

fn unix_ts(time: std::io::Result<std::time::SystemTime>) -> i64 {
    time.ok()
        .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
        .map(|d| d.as_secs() as i64)
        .unwrap_or(0)
}

fn entry_is_hidden(_name: &str, _meta: &fs::Metadata) -> bool {
    #[cfg(target_os = "windows")]
    {
        _meta.file_attributes() & 0x2 != 0
    }
    #[cfg(not(target_os = "windows"))]
    {
        _name.starts_with('.')
    }
}

fn entry_is_readonly(_meta: &fs::Metadata) -> bool {
    #[cfg(target_os = "windows")]
    {
        _meta.file_attributes() & 0x1 != 0
    }
    #[cfg(not(target_os = "windows"))]
    {
        _meta.permissions().readonly()
    }
}

pub fn list_directory_impl(path: &str, conn: Option<&Connection>) -> Result<Vec<FileEntry>, String> {
    let dir_path = std::path::Path::new(path);

    if !dir_path.exists() {
        return Err(format!("Ruta no existe: {}", path));
    }
    if !dir_path.is_dir() {
        return Err(format!("No es un directorio: {}", path));
    }

    let read_dir = fs::read_dir(dir_path).map_err(|e| format!("Error leyendo directorio: {}", e))?;

    let mut entries = Vec::new();
    for item in read_dir {
        let item = match item {
            Ok(e) => e,
            Err(_) => continue,
        };
        let meta = match item.metadata() {
            Ok(m) => m,
            Err(_) => continue,
        };

        let name = item.file_name().to_string_lossy().to_string();
        let entry_path = item.path().to_string_lossy().to_string();
        let is_dir = meta.is_dir();
        let size_bytes = if is_dir { None } else { Some(meta.len()) };

        let extension = if is_dir {
            None
        } else {
            item.path()
                .extension()
                .map(|e| e.to_string_lossy().to_lowercase())
        };

        let cached_size_bytes = if is_dir {
            conn.and_then(|c| {
                crate::db::cache_repo::get_cached_size(c, &entry_path)
                    .ok()
                    .flatten()
                    .map(|cached| cached.size_bytes)
            })
        } else {
            None
        };

        entries.push(FileEntry {
            name: name.clone(),
            path: entry_path,
            is_dir,
            size_bytes,
            cached_size_bytes,
            modified_at: unix_ts(meta.modified()),
            created_at: unix_ts(meta.created()),
            extension,
            is_hidden: entry_is_hidden(&name, &meta),
            is_readonly: entry_is_readonly(&meta),
        });
    }

    Ok(entries)
}

#[tauri::command]
pub async fn list_directory(path: String, state: State<'_, DbState>) -> Result<Vec<FileEntry>, String> {
    if mtp::is_mtp(&path) {
        return mtp::run(move || mtp::list(&path)).await;
    }
    let conn = state.0.lock().map_err(|e| e.to_string())?;
    list_directory_impl(&path, Some(&conn))
}

#[tauri::command]
pub fn get_file_info(path: String) -> Result<FileEntry, String> {
    let p = std::path::Path::new(&path);
    let meta = fs::metadata(p).map_err(|e| format!("Error obteniendo info: {}", e))?;

    let name = p
        .file_name()
        .map(|n| n.to_string_lossy().to_string())
        .unwrap_or_else(|| path.clone());

    let is_dir = meta.is_dir();
    let extension = if is_dir {
        None
    } else {
        p.extension().map(|e| e.to_string_lossy().to_lowercase())
    };

    Ok(FileEntry {
        name: name.clone(),
        path: path.clone(),
        is_dir,
        size_bytes: if is_dir { None } else { Some(meta.len()) },
        cached_size_bytes: None,
        modified_at: unix_ts(meta.modified()),
        created_at: unix_ts(meta.created()),
        extension,
        is_hidden: entry_is_hidden(&name, &meta),
        is_readonly: entry_is_readonly(&meta),
    })
}

const TEXT_SIZE_LIMIT: u64 = 2 * 1024 * 1024; // 2 MB

/// Copia un archivo del celular a la carpeta temporal y devuelve la ruta local
/// (para vistas previas, que necesitan un archivo en disco).
#[tauri::command]
pub async fn mtp_fetch(path: String) -> Result<String, String> {
    mtp::run(move || mtp::fetch(&path)).await
}

/// Ruta local utilizable: la misma, o la copia temporal si viene del celular.
async fn local_path(path: String) -> Result<String, String> {
    if mtp::is_mtp(&path) {
        mtp_fetch(path).await
    } else {
        Ok(path)
    }
}

#[tauri::command]
pub async fn read_text_file(path: String) -> Result<String, String> {
    let path = local_path(path).await?;
    let p = std::path::Path::new(&path);
    let meta = fs::metadata(p).map_err(|e| format!("No se puede acceder al archivo: {}", e))?;

    if meta.len() > TEXT_SIZE_LIMIT {
        return Err(format!(
            "El archivo es demasiado grande para previsualizar ({:.1} MB). Límite: 2 MB.",
            meta.len() as f64 / 1_048_576.0
        ));
    }

    let bytes = fs::read(p).map_err(|e| format!("Error leyendo archivo: {}", e))?;
    String::from_utf8(bytes)
        .or_else(|e| {
            // Fallback lossy para archivos con codificación mixta
            Ok(String::from_utf8_lossy(&e.into_bytes()).into_owned())
        })
        .map_err(|e: std::convert::Infallible| e.to_string())
}

/// Abre un archivo con la aplicación predeterminada del sistema
#[tauri::command]
pub async fn open_file(path: String) -> Result<(), String> {
    let path = local_path(path).await?;
    open::that(&path).map_err(|e| e.to_string())
}

/// Abre el Explorador de Windows y selecciona el archivo/carpeta
#[tauri::command]
pub fn reveal_in_explorer(path: String) -> Result<(), String> {
    std::process::Command::new("explorer")
        .arg(format!("/select,{}", path))
        .spawn()
        .map(|_| ())
        .map_err(|e| e.to_string())
}

/// Envía archivos o carpetas a la Papelera de Reciclaje (no borrado permanente)
#[tauri::command]
pub fn delete_entries(paths: Vec<String>) -> Result<(), String> {
    trash::delete_all(paths.iter().map(std::path::Path::new))
        .map_err(|e| e.to_string())
}

/// Abre la Papelera de Reciclaje en el Explorador de Windows
#[tauri::command]
pub fn open_recycle_bin() -> Result<(), String> {
    std::process::Command::new("explorer")
        .arg("shell:RecycleBinFolder")
        .spawn()
        .map(|_| ())
        .map_err(|e| e.to_string())
}

/// Renombra un archivo o carpeta dentro de su directorio padre
#[tauri::command]
pub fn rename_entry(old_path: String, new_name: String) -> Result<String, String> {
    let new_name = new_name.trim().to_string();
    if new_name.is_empty() {
        return Err("El nombre no puede estar vacío".to_string());
    }
    let old = std::path::Path::new(&old_path);
    let parent = old
        .parent()
        .ok_or_else(|| "No se puede obtener el directorio padre".to_string())?;
    let new_path = parent.join(&new_name);
    if new_path.exists() {
        return Err(format!("Ya existe '{}' en esta ubicación", new_name));
    }
    std::fs::rename(old, &new_path).map_err(|e| e.to_string())?;
    Ok(new_path.to_string_lossy().to_string())
}

/// Crea un nuevo directorio en la ruta especificada
#[tauri::command]
pub fn create_directory(path: String) -> Result<(), String> {
    std::fs::create_dir(&path).map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::tempdir;
    use std::fs::File;

    #[test]
    fn list_directory_returns_entries() {
        let dir = tempdir().unwrap();
        File::create(dir.path().join("file.txt")).unwrap();
        std::fs::create_dir(dir.path().join("subdir")).unwrap();

        let path = dir.path().to_string_lossy().to_string();
        let entries = list_directory_impl(&path, None).unwrap();

        assert_eq!(entries.len(), 2);
        let names: Vec<&str> = entries.iter().map(|e| e.name.as_str()).collect();
        assert!(names.contains(&"file.txt"));
        assert!(names.contains(&"subdir"));
    }

    #[test]
    fn list_directory_fails_on_missing_path() {
        let result = list_directory_impl("Z:\\ruta_que_no_existe_xyzabc", None);
        assert!(result.is_err());
    }

    #[test]
    fn file_entry_has_correct_fields() {
        let dir = tempdir().unwrap();
        let file_path = dir.path().join("test.rs");
        std::fs::write(&file_path, b"fn main() {}").unwrap();

        let entry = get_file_info(file_path.to_string_lossy().to_string()).unwrap();
        assert_eq!(entry.name, "test.rs");
        assert!(!entry.is_dir);
        assert_eq!(entry.extension.as_deref(), Some("rs"));
        assert!(entry.size_bytes.is_some());
    }
}
