use rusqlite::Connection;
use std::path::PathBuf;
use std::sync::Mutex;

pub struct DbState(pub Mutex<Connection>);

pub fn init_db(app_data_dir: PathBuf) -> Result<DbState, Box<dyn std::error::Error>> {
    std::fs::create_dir_all(&app_data_dir)?;
    let db_path = app_data_dir.join("super-explorer.db");
    let conn = Connection::open(&db_path)?;
    super::migrations::run_migrations(&conn)?;
    Ok(DbState(Mutex::new(conn)))
}
