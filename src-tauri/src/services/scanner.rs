use crate::models::FolderSizeResult;
use rayon::prelude::*;
use std::fs;
use std::path::Path;
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::Instant;

/// Traversal recursivo con paralelismo por nivel.
/// Para cada directorio: lee hijos secuencialmente (read_dir es I/O secuencial),
/// acumula archivos atómicamente, y recursa en subcarpetas en paralelo via rayon.
fn scan_dir(path: &Path, total_bytes: &AtomicU64, file_count: &AtomicU64, dir_count: &AtomicU64) {
    let entries = match fs::read_dir(path) {
        Ok(rd) => rd.filter_map(|e| e.ok()).collect::<Vec<_>>(),
        Err(_) => return, // sin acceso (permisos) — silencioso
    };

    let mut subdirs = Vec::new();

    for entry in entries {
        let ft = match entry.file_type() {
            Ok(ft) => ft,
            Err(_) => continue,
        };

        if ft.is_file() {
            if let Ok(meta) = entry.metadata() {
                total_bytes.fetch_add(meta.len(), Ordering::Relaxed);
                file_count.fetch_add(1, Ordering::Relaxed);
            }
        } else if ft.is_dir() {
            dir_count.fetch_add(1, Ordering::Relaxed);
            subdirs.push(entry.path());
        }
        // symlinks ignorados — evita ciclos de referencia circular
    }

    // Rayon distribuye las subcarpetas entre los CPU cores disponibles.
    // Cada rama del árbol se explora concurrentemente via work-stealing.
    subdirs.par_iter().for_each(|subdir| {
        scan_dir(subdir, total_bytes, file_count, dir_count);
    });
}

pub fn scan_blocking(path: &str) -> Result<FolderSizeResult, String> {
    let start = Instant::now();

    let total_bytes = AtomicU64::new(0);
    let file_count = AtomicU64::new(0);
    let dir_count = AtomicU64::new(0);

    scan_dir(
        Path::new(path),
        &total_bytes,
        &file_count,
        &dir_count,
    );

    Ok(FolderSizeResult {
        path: path.to_string(),
        total_bytes: total_bytes.load(Ordering::Relaxed),
        file_count: file_count.load(Ordering::Relaxed),
        dir_count: dir_count.load(Ordering::Relaxed),
        duration_ms: start.elapsed().as_millis() as u64,
        from_cache: false,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs::File;
    use std::io::Write;
    use tempfile::tempdir;

    #[test]
    fn scan_counts_files_and_size() {
        let dir = tempdir().unwrap();
        {
            let mut f1 = File::create(dir.path().join("a.txt")).unwrap();
            f1.write_all(b"hello world").unwrap();
        }
        {
            let mut f2 = File::create(dir.path().join("b.txt")).unwrap();
            f2.write_all(b"123").unwrap();
        }
        let sub = dir.path().join("sub");
        std::fs::create_dir(&sub).unwrap();
        {
            let mut f3 = File::create(sub.join("nested.txt")).unwrap();
            f3.write_all(b"nested").unwrap(); // 6 bytes
        }

        let result = scan_blocking(&dir.path().to_string_lossy()).unwrap();
        assert_eq!(result.file_count, 3);
        assert_eq!(result.dir_count, 1);
        assert_eq!(result.total_bytes, 14 + 6); // 11 + 3 + 6
        assert!(!result.from_cache);
    }

    #[test]
    fn scan_empty_dir_returns_zeros() {
        let dir = tempdir().unwrap();
        let result = scan_blocking(&dir.path().to_string_lossy()).unwrap();
        assert_eq!(result.file_count, 0);
        assert_eq!(result.total_bytes, 0);
    }

    #[test]
    fn scan_nested_dirs_counted() {
        let dir = tempdir().unwrap();
        let _sub1 = dir.path().join("sub1");
        let sub2 = dir.path().join("sub1").join("sub2");
        std::fs::create_dir_all(&sub2).unwrap();
        {
            File::create(sub2.join("deep.txt")).unwrap()
                .write_all(b"deep").unwrap();
        }

        let result = scan_blocking(&dir.path().to_string_lossy()).unwrap();
        assert_eq!(result.dir_count, 2); // sub1 + sub2
        assert_eq!(result.file_count, 1);
        assert_eq!(result.total_bytes, 4);
    }
}
