---
description: Agregar una query con caché SQLite en el backend y react-query en el frontend
---

# Skill: Agregar Query con Caché

## Patrón estándar del proyecto

### Backend (Rust)
```rust
// 1. Definir el repositorio en db/cache_repo.rs
pub fn get_algo(conn: &Connection, key: &str) -> Result<Option<T>, String> {
    // Query con TTL check
    let min_ts = now_secs() - CACHE_TTL_SECS;
    conn.query_row(/* ... WHERE ts > min_ts */, ...)
        .optional()
        .map_err(|e| e.to_string())
}

pub fn save_algo(conn: &Connection, data: &T) -> Result<(), String> {
    conn.execute("INSERT OR REPLACE INTO ...", ...)
        .map_err(|e| e.to_string())?;
    Ok(())
}

// 2. Implementar el comando
#[tauri::command]
pub fn get_algo_command(key: String, state: State<'_, DbState>) -> Result<Option<T>, String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;
    db::cache_repo::get_algo(&conn, &key)
}
```

### Frontend (TypeScript)
```typescript
// 1. Agregar wrapper en lib/tauri.ts
getAlgo: (key: string) => invoke<T | null>('get_algo_command', { key }),

// 2. Hook con react-query
export function useAlgo(key: string) {
  return useQuery({
    queryKey: ['algo', key],
    queryFn: () => tauriApi.getAlgo(key),
    staleTime: 30_000, // sincronizar con CACHE_TTL_SECS del backend
    enabled: !!key,
  })
}
```

### TTL guidelines
- Metadatos de archivo: 5 segundos (pueden cambiar frecuentemente)
- Información de disco: 15 segundos
- Tamaño de carpeta: 30 minutos (costoso de calcular)
- Drives disponibles: 30 segundos
