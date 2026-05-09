use portable_pty::{native_pty_system, CommandBuilder, PtySize};
use std::io::{Read, Write};
use std::sync::{Arc, Mutex};
use tauri::{AppHandle, Emitter, State};

#[derive(Default)]
pub struct PtyState {
    writer: Option<Box<dyn Write + Send>>,
    master: Option<Box<dyn portable_pty::MasterPty + Send>>,
}

fn find_shell() -> String {
    // Probar pwsh (PowerShell 7) primero, luego powershell.exe
    if std::process::Command::new("pwsh")
        .arg("-NoProfile")
        .arg("-Command")
        .arg("exit")
        .output()
        .is_ok()
    {
        "pwsh".to_string()
    } else {
        "powershell.exe".to_string()
    }
}

#[tauri::command]
pub fn pty_spawn(
    cols: u16,
    rows: u16,
    cwd: String,
    state: State<'_, Arc<Mutex<PtyState>>>,
    app: AppHandle,
) -> Result<(), String> {
    // Limpiar sesión anterior si existe
    {
        let mut s = state.lock().map_err(|e| e.to_string())?;
        s.writer = None;
        s.master = None;
    }

    let pty_system = native_pty_system();

    let pair = pty_system
        .openpty(PtySize {
            rows,
            cols,
            pixel_width: 0,
            pixel_height: 0,
        })
        .map_err(|e| e.to_string())?;

    let shell = find_shell();
    let mut cmd = CommandBuilder::new(&shell);
    cmd.cwd(&cwd);

    // Spawnear el proceso shell en el slave de la PTY
    let child = pair.slave.spawn_command(cmd).map_err(|e| e.to_string())?;

    // Obtener writer (stdin del proceso) y reader (stdout/stderr) del master
    let writer = pair.master.take_writer().map_err(|e| e.to_string())?;
    let reader = pair.master.try_clone_reader().map_err(|e| e.to_string())?;

    // Almacenar writer y master para los comandos write/resize
    {
        let mut s = state.lock().map_err(|e| e.to_string())?;
        s.writer = Some(writer);
        s.master = Some(pair.master);
    }

    // Thread de fondo: leer output del proceso y emitir eventos al frontend
    let app_handle = app.clone();
    std::thread::spawn(move || {
        let _child = child; // mantener el proceso vivo
        let mut reader = reader;
        let mut buf = [0u8; 4096];
        loop {
            match reader.read(&mut buf) {
                Ok(0) | Err(_) => {
                    // Proceso terminó o error — notificar al frontend
                    let _ = app_handle.emit("pty:exit", ());
                    break;
                }
                Ok(n) => {
                    // Usar from_utf8_lossy para manejar ANSI + UTF-8
                    let data = String::from_utf8_lossy(&buf[..n]).into_owned();
                    let _ = app_handle.emit("pty:data", data);
                }
            }
        }
    });

    Ok(())
}

#[tauri::command]
pub fn pty_write(
    data: String,
    state: State<'_, Arc<Mutex<PtyState>>>,
) -> Result<(), String> {
    let mut s = state.lock().map_err(|e| e.to_string())?;
    if let Some(writer) = s.writer.as_mut() {
        writer
            .write_all(data.as_bytes())
            .map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
pub fn pty_resize(
    cols: u16,
    rows: u16,
    state: State<'_, Arc<Mutex<PtyState>>>,
) -> Result<(), String> {
    let s = state.lock().map_err(|e| e.to_string())?;
    if let Some(master) = s.master.as_ref() {
        master
            .resize(PtySize {
                rows,
                cols,
                pixel_width: 0,
                pixel_height: 0,
            })
            .map_err(|e| e.to_string())?;
    }
    Ok(())
}
