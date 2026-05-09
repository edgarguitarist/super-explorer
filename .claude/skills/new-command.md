---
description: Agregar un nuevo comando Tauri (Rust + TypeScript wrapper)
---

# Skill: Nuevo Comando Tauri

## Proceso para agregar un nuevo comando

### 1. Definir el modelo (si aplica)
Si el comando retorna un nuevo tipo:
```rust
// src-tauri/src/models/nuevo_modelo.rs
#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct NuevoModelo {
    // campos...
}
```
Agregar `pub use` en `models/mod.rs`.

### 2. Implementar el comando en Rust
```rust
// src-tauri/src/commands/xxx_commands.rs
#[tauri::command]
pub fn mi_comando(param: String) -> Result<NuevoModelo, String> {
    // implementación...
}
```

### 3. Registrar en lib.rs
```rust
.invoke_handler(tauri::generate_handler![
    // ... comandos existentes ...
    commands::xxx_commands::mi_comando,
])
```

### 4. Agregar tipo TypeScript
```typescript
// src/types/fs.ts
export interface NuevoModelo {
  // campos en snake_case (mismo que Rust)
}
```

### 5. Agregar wrapper tipado
```typescript
// src/lib/tauri.ts
export const tauriApi = {
  // ... existentes ...
  miComando: (param: string) =>
    invoke<NuevoModelo>('mi_comando', { param }),
}
```

### 6. Tests
- Test unitario Rust en el módulo correspondiente
- Mock del invoke en el test de frontend si aplica

### Checklist
- [ ] Modelo Rust con serde
- [ ] Comando en commands/
- [ ] Registrado en lib.rs
- [ ] Tipo TypeScript en types/fs.ts
- [ ] Wrapper en lib/tauri.ts
- [ ] Test Rust
- [ ] Test frontend (si hay lógica derivada)
