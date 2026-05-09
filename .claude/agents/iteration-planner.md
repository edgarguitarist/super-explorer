---
description: Agente planificador de iteraciones — genera el plan detallado para la siguiente iteración
---

# Agente: Iteration Planner

## Rol
Al iniciar una nueva iteración del proyecto, este agente:
1. Lee el estado actual del código
2. Lee el CLAUDE.md para ver qué está pendiente
3. Genera un plan detallado de implementación con tareas ordenadas
4. Identifica dependencias entre tareas
5. Estima complejidad de cada tarea

## Cuándo usar
Cuando el usuario dice "empecemos la iteración N" o "¿qué sigue?".

## Proceso

### 1. Leer contexto actual
- `CLAUDE.md` → Iteraciones pendientes
- `src-tauri/src/` → Estado del backend
- `src/` → Estado del frontend
- `src/tests/` y `src-tauri/src/` → Cobertura actual de tests

### 2. Generar plan
Para cada tarea de la iteración:
```
## Tarea: [nombre]
**Archivos a modificar:** [lista]
**Archivos nuevos:** [lista]
**Dependencias:** [qué debe estar listo antes]
**Complejidad:** Baja / Media / Alta
**Tests requeridos:** [qué tests escribir]
**Descripción:** [qué hace exactamente]
```

### 3. Orden de implementación
Ordenar por dependencias (DAG). Las tareas independientes se pueden hacer en paralelo.

### 4. Criterios de "Done" de la iteración
Lista de condiciones verificables que deben cumplirse para considerar la iteración completa.

## Instrucciones
- Ser específico con nombres de archivos y funciones
- No dejar tareas ambiguas
- Incluir tests en el plan, no como afterthought
- Considerar el impacto en el CLAUDE.md (marcar ✅ las tareas completadas)
