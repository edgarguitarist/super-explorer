use crate::models::{DiskInfo, DriveInfo};
use crate::services::mtp;
use sysinfo::Disks;

#[tauri::command]
pub async fn list_drives() -> Result<Vec<DriveInfo>, String> {
    let mut drives: Vec<DriveInfo> = Disks::new_with_refreshed_list()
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

    // Celulares por MTP: si fallan, igual se muestran los discos.
    if let Ok(phones) = mtp::run(mtp::drives).await {
        drives.extend(phones);
    }

    Ok(drives)
}

#[tauri::command]
pub async fn get_disk_info(drive: String) -> Result<DiskInfo, String> {
    if mtp::is_mtp(&drive) {
        return mtp::run(move || mtp::disk_info(&drive)).await;
    }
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
