use crate::models::{FolderSizeCache, FolderSizeResult};
use rusqlite::{params, Connection, OptionalExtension};
use std::time::{SystemTime, UNIX_EPOCH};

const CACHE_TTL_SECS: i64 = 7 * 24 * 60 * 60; // 7 días — solo se invalida explícitamente

fn now_secs() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs() as i64
}

pub fn get_cached_size(conn: &Connection, path: &str) -> Result<Option<FolderSizeCache>, String> {
    let min_ts = now_secs() - CACHE_TTL_SECS;
    conn.query_row(
        "SELECT path, size_bytes, file_count, dir_count, scanned_at, is_complete
         FROM folder_size_cache
         WHERE path = ?1 AND scanned_at > ?2 AND is_complete = 1",
        params![path, min_ts],
        |row| {
            Ok(FolderSizeCache {
                path: row.get(0)?,
                size_bytes: row.get::<_, i64>(1)? as u64,
                file_count: row.get::<_, i64>(2)? as u64,
                dir_count: row.get::<_, i64>(3)? as u64,
                scanned_at: row.get(4)?,
                is_complete: row.get::<_, i64>(5)? != 0,
            })
        },
    )
    .optional()
    .map_err(|e| e.to_string())
}

pub fn save_folder_size(conn: &Connection, result: &FolderSizeResult) -> Result<(), String> {
    conn.execute(
        "INSERT OR REPLACE INTO folder_size_cache
         (path, size_bytes, file_count, dir_count, scanned_at, is_complete)
         VALUES (?1, ?2, ?3, ?4, ?5, 1)",
        params![
            result.path,
            result.total_bytes as i64,
            result.file_count as i64,
            result.dir_count as i64,
            now_secs(),
        ],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

pub fn invalidate_cache(conn: &Connection, path: &str) -> Result<(), String> {
    conn.execute("DELETE FROM folder_size_cache WHERE path = ?1", params![path])
        .map_err(|e| e.to_string())?;
    Ok(())
}

/// Elimina todas las entradas cuyo path comienza con `path\` (hijos directos e indirectos).
/// En SQLite LIKE, `%` es comodín y `\` es literal en Windows paths — no necesita escape.
pub fn invalidate_children_cache(conn: &Connection, path: &str) -> Result<(), String> {
    let prefix = format!("{}\\%", path.trim_end_matches('\\'));
    conn.execute(
        "DELETE FROM folder_size_cache WHERE path LIKE ?1",
        params![prefix],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

pub fn clear_all_cache(conn: &Connection) -> Result<(), String> {
    conn.execute("DELETE FROM folder_size_cache", [])
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db::migrations::run_migrations;
    use rusqlite::Connection;

    fn make_conn() -> Connection {
        let conn = Connection::open_in_memory().unwrap();
        run_migrations(&conn).unwrap();
        conn
    }

    fn make_result(path: &str, bytes: u64) -> FolderSizeResult {
        FolderSizeResult {
            path: path.to_string(),
            total_bytes: bytes,
            file_count: 10,
            dir_count: 3,
            duration_ms: 50,
            from_cache: false,
        }
    }

    #[test]
    fn save_and_retrieve_cache() {
        let conn = make_conn();
        let r = make_result("C:\\test", 1_000_000);
        save_folder_size(&conn, &r).unwrap();

        let cached = get_cached_size(&conn, "C:\\test").unwrap();
        assert!(cached.is_some());
        let c = cached.unwrap();
        assert_eq!(c.size_bytes, 1_000_000);
        assert_eq!(c.file_count, 10);
    }

    #[test]
    fn invalidate_removes_entry() {
        let conn = make_conn();
        save_folder_size(&conn, &make_result("C:\\del", 500)).unwrap();
        invalidate_cache(&conn, "C:\\del").unwrap();
        assert!(get_cached_size(&conn, "C:\\del").unwrap().is_none());
    }

    #[test]
    fn clear_all_removes_everything() {
        let conn = make_conn();
        save_folder_size(&conn, &make_result("C:\\a", 100)).unwrap();
        save_folder_size(&conn, &make_result("C:\\b", 200)).unwrap();
        clear_all_cache(&conn).unwrap();
        assert!(get_cached_size(&conn, "C:\\a").unwrap().is_none());
        assert!(get_cached_size(&conn, "C:\\b").unwrap().is_none());
    }
}
