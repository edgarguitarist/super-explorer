mod commands;
mod db;
mod models;
mod services;

use std::sync::{Arc, Mutex};
use tauri::Manager;

pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let app_data_dir = app
                .path()
                .app_data_dir()
                .expect("no se pudo obtener directorio de datos");
            let db_state =
                db::connection::init_db(app_data_dir).expect("no se pudo inicializar la base de datos");
            app.manage(db_state);
            app.manage(services::watcher::WatcherState::new());
            app.manage(Arc::new(Mutex::new(
                commands::pty_commands::PtyState::default(),
            )));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::fs_commands::list_directory,
            commands::fs_commands::get_file_info,
            commands::disk_commands::list_drives,
            commands::disk_commands::get_disk_info,
            commands::size_commands::scan_folder_size,
            commands::size_commands::get_cached_size,
            commands::size_commands::invalidate_cache,
            commands::size_commands::clear_all_cache,
            commands::watch_commands::watch_directory,
            commands::watch_commands::unwatch_directory,
            commands::watch_commands::invalidate_path_cache,
            commands::fs_commands::read_text_file,
            commands::fs_commands::mtp_fetch,
            commands::fs_commands::open_file,
            commands::fs_commands::reveal_in_explorer,
            commands::fs_commands::delete_entries,
            commands::fs_commands::rename_entry,
            commands::fs_commands::create_directory,
            commands::fs_commands::open_recycle_bin,
            commands::bookmark_commands::list_bookmarks,
            commands::bookmark_commands::add_bookmark,
            commands::bookmark_commands::remove_bookmark,
            commands::bookmark_commands::is_bookmarked,
            commands::pty_commands::pty_spawn,
            commands::pty_commands::pty_write,
            commands::pty_commands::pty_resize,
        ])
        .run(tauri::generate_context!())
        .expect("error al ejecutar la aplicación Tauri");
}
