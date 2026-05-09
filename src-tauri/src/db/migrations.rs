use rusqlite::{Connection, Result};

pub fn run_migrations(conn: &Connection) -> Result<()> {
    conn.execute_batch(
        "
        PRAGMA journal_mode=WAL;
        PRAGMA synchronous=NORMAL;
        PRAGMA foreign_keys=ON;

        CREATE TABLE IF NOT EXISTS folder_size_cache (
            path        TEXT PRIMARY KEY,
            size_bytes  INTEGER NOT NULL,
            file_count  INTEGER NOT NULL,
            dir_count   INTEGER NOT NULL,
            scanned_at  INTEGER NOT NULL,
            is_complete INTEGER NOT NULL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS bookmarks (
            id         INTEGER PRIMARY KEY AUTOINCREMENT,
            path       TEXT NOT NULL UNIQUE,
            label      TEXT,
            created_at INTEGER NOT NULL
        );

        CREATE TABLE IF NOT EXISTS navigation_history (
            id         INTEGER PRIMARY KEY AUTOINCREMENT,
            path       TEXT NOT NULL,
            visited_at INTEGER NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_cache_scanned_at
            ON folder_size_cache(scanned_at);
        CREATE INDEX IF NOT EXISTS idx_history_visited
            ON navigation_history(visited_at DESC);
        ",
    )
}

#[cfg(test)]
mod tests {
    use super::*;
    use rusqlite::Connection;

    #[test]
    fn migrations_run_without_error() {
        let conn = Connection::open_in_memory().unwrap();
        assert!(run_migrations(&conn).is_ok());
    }

    #[test]
    fn migrations_are_idempotent() {
        let conn = Connection::open_in_memory().unwrap();
        run_migrations(&conn).unwrap();
        assert!(run_migrations(&conn).is_ok());
    }
}
