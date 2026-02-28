# DUS Projects OS Monorepo

Monorepo oficial de DUS Projects OS.

Stack actual:
- Backend: NestJS + Prisma + PostgreSQL
- Frontend: React + Vite
- Orquestación: Docker Compose
- Monorepo: Turborepo + npm workspaces

## Estado actual

El sistema está operativo end-to-end para:
- gobernanza de fases `IDEA -> ANALYSIS -> PMV -> BUILD -> SUPPORT`
- approvals y gates en backend
- workspace de BUILD
- skills por fase con auditoría
- memoria persistente por proyecto/fase
- AI Personality Engine (perfil activo)

## Estructura

- `apps/backend`: API y reglas de negocio
- `apps/frontend`: UI
- `packages/config`: configuración compartida
- `packages/types`: tipos compartidos
- `docs`: documentación canónica centralizada

## Comandos raíz

- `npm run dev`
- `npm run build`
- `npm run test`
- `npm run lint`

## Levantar local con Docker

1. `docker compose up --build -d`
2. Frontend: `http://localhost:5173`
3. Backend: `http://localhost:3000`

Credenciales seed por defecto:
- `admin@dusos.local / Admin123!`

## Configuración AI (OpenAI)

En `apps/backend/.env`:

```env
AI_PROVIDER=openai
OPENAI_API_KEY=tu_api_key
OPENAI_MODEL=gpt-4o-mini
```

Luego:

```bash
docker compose up --build -d backend
```

## Documentación canónica

- `docs/README.md` (índice)
- `docs/RULES.md` (reglas de negocio y seguridad)
- `docs/architecture.md` (arquitectura actual)
- `docs/OPERATIONS.md` (operación local, docker, validación)
- `apps/backend/docs/implementation/API.md` (contrato HTTP vigente)
- `apps/backend/docs/implementation/AI_EXECUTION_INTEGRATION_REPORT.md` (arquitectura AI, skills, memory, personality)

## Regla de documentación

Toda documentación nueva o cambios de comportamiento deben actualizar primero:
1. `docs/README.md`
2. documento canónico correspondiente
3. referencias en `README.md` raíz
