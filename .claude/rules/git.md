---
description: Convenciones de Git para Super Explorer
---

# Reglas Git — Super Explorer

## Commits
- Formato: `tipo(alcance): descripción corta en inglés`
- Tipos válidos: `feat`, `fix`, `test`, `refactor`, `docs`, `chore`, `perf`
- Ejemplos:
  - `feat(scanner): add rayon parallel size calculation`
  - `fix(db): handle expired cache entries correctly`
  - `test(fs_commands): add edge cases for hidden files`
- Sin punto final en el asunto. Máx. 72 caracteres.

## Ramas
- `main` — siempre compilable y con todos los tests pasando
- `feat/<nombre>` — nueva feature de una iteración
- `fix/<nombre>` — corrección de bug
- Naming en inglés, kebab-case.

## PRs
- Un PR por feature/fix.
- El título del PR sigue el mismo formato de commit.
- Incluir descripción: qué cambia, por qué, cómo probarlo.
- Tests deben pasar antes de merge.

## Lo que NO hacer
- No hacer `git add .` sin revisar qué se incluye.
- No subir archivos `target/`, `node_modules/`, `.env`.
- No hacer force-push a `main`.
