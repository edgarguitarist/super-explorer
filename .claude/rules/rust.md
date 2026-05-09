---
description: Reglas de Rust para el backend de Super Explorer
---

# Reglas Rust — Super Explorer

## Seguridad y corrección
- Nunca usar `unwrap()` en código de producción fuera de tests. Usar `?`, `.map_err()` o `expect()` con mensaje descriptivo.
- Todos los comandos Tauri retornan `Result<T, String>`. Mapear errores con `.map_err(|e| e.to_string())`.
- Rutas de archivo siempre como `String` en la API pública (no `PathBuf`) para compatibilidad con la capa de serialización Tauri.
- Usar `Arc<AtomicU64>` para contadores compartidos entre threads de rayon — nunca `Mutex` en hot paths.

## Estructura de módulos
- Un archivo por módulo. Exponer con `pub use` en `mod.rs`.
- Los structs de modelos llevan siempre `#[derive(Debug, Serialize, Deserialize, Clone)]`.
- Los structs de eventos (emitidos al frontend) añaden `#[serde(rename_all = "camelCase")]` si el frontend los consume en camelCase.

## Base de datos
- Todas las operaciones SQLite en `db/cache_repo.rs` aceptan `&Connection` y retornan `Result<T, String>`.
- El bloqueo del Mutex de la DB debe ser el más corto posible. Liberar antes de operaciones async.
- Tests de DB siempre con `Connection::open_in_memory()`.

## Tests
- Tests unitarios en el mismo archivo con `#[cfg(test)]`.
- Tests que necesiten filesystem usan `tempfile::tempdir()`.
- Cobertura mínima: 80% en `services/` y `db/`.
- Convención de nombres: `prueba_describe_comportamiento_esperado`.
