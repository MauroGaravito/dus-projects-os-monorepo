# Arquitectura actual

## 1. Topología

- `apps/backend`: NestJS API + Prisma ORM
- `apps/frontend`: React + Vite SPA
- `postgres` (docker): base de datos transaccional
- `minio` (docker): preparado para assets/documentos futuros

## 2. Principios

- Backend es la fuente de verdad.
- UI no decide reglas de transición ni approvals.
- Ninguna herramienta AI ejecuta acciones críticas sin `user_approved=true`.
- Estado de proyecto/fase se valida en servicios de dominio.

## 3. Capas backend

- `modules/project|phase|approval|milestone|build`: gobernanza y ejecución
- `modules/skill`: registro y ejecución controlada de skills
- `modules/memory`: memoria persistente por proyecto/fase/tipo
- `modules/ai-profile`: personalidad AI activa y auditada
- `modules/phase-ai|ai`: ensamblado de contexto e integración con proveedor LLM

## 4. Flujo AI unificado

1. Usuario ejecuta skill o acción AI.
2. Backend valida fase actual, tools permitidos y aprobación explícita.
3. Se construye contexto acumulado (`IDEA -> ... -> fase actual`).
4. Se inyecta memoria relevante y perfil AI activo.
5. Se invoca proveedor (`openai|anthropic|deterministic`).
6. Se persiste auditoría + memoria operacional.

## 5. Frontend

- `ProjectDetail`: gobernanza (IDEA/ANALYSIS/PMV), approvals, transición a BUILD
- `BuildWorkspace`: ejecución, milestones, implementation log, delivery approval
- `SkillPanelByPhase`: skills por fase, aprobación explícita y resultado
- `MemoryViewer`: visualización/alta/borrado de memoria
- `AiProfilePanel`: gestión de perfil AI (según rol)
- UI segmentada por vistas y navegación lateral contextual para evitar pantallas saturadas:
  - Project: `overview`, `governance`, `approvals`, `ai`
  - Build: `dashboard`, `execution`, `delivery`, `intelligence`

## 6. Contratos canónicos

- API HTTP: `apps/backend/docs/implementation/API.md`
- Integración AI: `apps/backend/docs/implementation/AI_EXECUTION_INTEGRATION_REPORT.md`
- Reglas operativas: `docs/RULES.md`
