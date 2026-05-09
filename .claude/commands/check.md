---
description: Verificar que el proyecto compila sin errores (Rust + TypeScript)
---

# /check — Verificación de Compilación

Verifica que todo compila sin errores:

```bash
# TypeScript type check
npx tsc --noEmit

# Rust check (rápido, sin compilar binarios)
cd src-tauri && cargo check && cd ..

# Rust lints
cd src-tauri && cargo clippy -- -D warnings && cd ..
```
