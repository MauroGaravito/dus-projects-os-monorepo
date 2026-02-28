# Arquitectura Frontend

## Objetivo

Presentar el flujo de gobernanza y BUILD sin duplicar reglas de dominio backend.

## Estructura

- `src/pages`: pantallas (`ProjectsList`, `ProjectDetail`, `BuildWorkspace`)
- `src/components`: UI reutilizable y paneles de flujo
- `src/api`: clientes HTTP por recurso
- `src/types`: contratos de datos para UI
- `src/styles`: tokens y estilos globales

## Integraciones AI UI

- `SkillPanelByPhase`: ejecución manual de skills con confirmación explícita
- `MemoryViewer`: consulta/alta/borrado de memoria por fase
- `AiProfilePanel`: edición y activación de perfil AI (según rol)

## Distribución de interfaz (actual)

- Navegación lateral dinámica con contexto de proyecto:
  - `Overview`, `Governance`, `Approvals`, `AI Control`
  - `Build Dashboard`, `Build Execution`, `Build Delivery`, `Build Intelligence`
- `ProjectDetail` se divide por vistas (`?view=`) para evitar pantalla única saturada.
- `BuildWorkspace` se divide por vistas (`dashboard/execution/delivery/intelligence`).
- Se añadieron widgets visuales (medidores radiales y KPI cards) para lectura ejecutiva rápida.

## Regla clave

El frontend nunca bypassa reglas de fase, approvals o tools; todo se valida en backend.
