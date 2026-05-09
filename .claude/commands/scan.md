---
description: Ejecutar todos los tests del proyecto (Rust + Frontend)
---

# /scan — Test Suite Completa

Ejecuta todos los tests del proyecto en orden:

```bash
# 1. Tests Rust
cd src-tauri && cargo test && cd ..

# 2. Tests frontend
npm run test -- --run

# 3. Type check TypeScript
npx tsc --noEmit
```

Si alguno falla, reportar el error con el contexto completo antes de continuar.
