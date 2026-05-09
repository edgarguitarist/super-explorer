use rusqlite::{params, Connection};
use serde::{Deserialize, Serialize};
use std::time::{SystemTime, UNIX_EPOCH};

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Bookmark {
    pub id: i64,
    pub path: String,
    pub label: Option<String>,
    pub created_at: i64,
}

fn now_secs() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs() as i64
}

pub fn list_bookmarks(conn: &Connection) -> Result<Vec<Bookmark>, String> {
    let mut stmt = conn
        .prepare("SELECT id, path, label, created_at FROM bookmarks ORDER BY created_at ASC")
        .map_err(|e| e.to_string())?;

    let rows = stmt
        .query_map([], |row| {
            Ok(Bookmark {
                id: row.get(0)?,
                path: row.get(1)?,
                label: row.get(2)?,
                created_at: row.get(3)?,
            })
        })
        .map_err(|e| e.to_string())?;

    rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
}

pub fn add_bookmark(conn: &Connection, path: &str, label: Option<&str>) -> Result<(), String> {
    conn.execute(
        "INSERT OR IGNORE INTO bookmarks (path, label, created_at) VALUES (?1, ?2, ?3)",
        params![path, label, now_secs()],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

pub fn remove_bookmark(conn: &Connection, path: &str) -> Result<(), String> {
    conn.execute("DELETE FROM bookmarks WHERE path = ?1", params![path])
        .map_err(|e| e.to_string())?;
    Ok(())
}

pub fn is_bookmarked(conn: &Connection, path: &str) -> Result<bool, String> {
    let count: i64 = conn
        .query_row(
            "SELECT COUNT(*) FROM bookmarks WHERE path = ?1",
            params![path],
            |row| row.get(0),
        )
        .map_err(|e| e.to_string())?;
    Ok(count > 0)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db::migrations::run_migrations;

    fn make_conn() -> Connection {
        let conn = Connection::open_in_memory().unwrap();
        run_migrations(&conn).unwrap();
        conn
    }

    #[test]
    fn add_and_list_bookmarks() {
        let conn = make_conn();
        add_bookmark(&conn, "C:\\Users\\Edgar\\Documents", Some("Docs")).unwrap();
        add_bookmark(&conn, "C:\\Projects", None).unwrap();

        let list = list_bookmarks(&conn).unwrap();
        assert_eq!(list.len(), 2);
        assert_eq!(list[0].path, "C:\\Users\\Edgar\\Documents");
        assert_eq!(list[0].label.as_deref(), Some("Docs"));
        assert!(list[1].label.is_none());
    }

    #[test]
    fn remove_bookmark_works() {
        let conn = make_conn();
        add_bookmark(&conn, "C:\\Temp", None).unwrap();
        assert_eq!(list_bookmarks(&conn).unwrap().len(), 1);

        remove_bookmark(&conn, "C:\\Temp").unwrap();
        assert_eq!(list_bookmarks(&conn).unwrap().len(), 0);
    }

    #[test]
    fn duplicate_add_ignored() {
        let conn = make_conn();
        add_bookmark(&conn, "C:\\Same", None).unwrap();
        add_bookmark(&conn, "C:\\Same", None).unwrap(); // INSERT OR IGNORE
        assert_eq!(list_bookmarks(&conn).unwrap().len(), 1);
    }

    #[test]
    fn is_bookmarked_returns_correct() {
        let conn = make_conn();
        assert!(!is_bookmarked(&conn, "C:\\X").unwrap());
        add_bookmark(&conn, "C:\\X", None).unwrap();
        assert!(is_bookmarked(&conn, "C:\\X").unwrap());
    }
}
