---
description: Diagnosticar y arreglar errores de compilación en Rust
---

# /fix-rust — Arreglar Errores Rust

Cuando hay un error de compilación en Rust:

1. Correr `cd src-tauri && cargo check 2>&1` para obtener todos los errores
2. Analizar cada error y su contexto en el archivo correspondiente
3. Aplicar las correcciones necesarias
4. Verificar con `cargo check` nuevamente
5. Si pasa, correr `cargo test --lib` para confirmar que los tests siguen pasando

Prioridad de corrección:
- Errores de tipos antes que warnings
- Sin `allow(unused_*)` a menos que sea estrictamente necesario
- Mantener las reglas de `rules/rust.md`
