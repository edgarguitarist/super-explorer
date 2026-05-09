use crate::models::{DiskInfo, DriveInfo};
use sysinfo::Disks;

#[tauri::command]
pub fn list_drives() -> Result<Vec<DriveInfo>, String> {
    let disks = Disks::new_with_refreshed_list();

    let drives: Vec<DriveInfo> = disks
        .iter()
        .map(|disk| {
            let total = disk.total_space();
            let available = disk.available_space();
            let drive_type = match disk.kind() {
                sysinfo::DiskKind::SSD => "SSD".to_string(),
                sysinfo::DiskKind::HDD => "HDD".to_string(),
                sysinfo::DiskKind::Unknown(_) => "Desconocido".to_string(),
            };
            DriveInfo {
                name: disk.name().to_string_lossy().to_string(),
                mount_point: disk.mount_point().to_string_lossy().to_string(),
                total_bytes: total,
                available_bytes: available,
                used_bytes: total.saturating_sub(available),
                drive_type,
            }
        })
        .collect();

    Ok(drives)
}

#[tauri::command]
pub fn get_disk_info(drive: String) -> Result<DiskInfo, String> {
    let disks = Disks::new_with_refreshed_list();

    let disk = disks
        .iter()
        .find(|d| {
            d.mount_point()
                .to_string_lossy()
                .to_uppercase()
                .starts_with(&drive.to_uppercase())
        })
        .ok_or_else(|| format!("Drive no encontrado: {}", drive))?;

    let total = disk.total_space();
    let available = disk.available_space();
    let used = total.saturating_sub(available);
    let used_percent = if total > 0 {
        (used as f64 / total as f64) * 100.0
    } else {
        0.0
    };

    Ok(DiskInfo {
        total_bytes: total,
        available_bytes: available,
        used_bytes: used,
        used_percent,
    })
}
