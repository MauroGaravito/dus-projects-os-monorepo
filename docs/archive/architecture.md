# Architecture

## System Overview

DUS Projects OS is a monorepo with a web frontend and a governance-focused backend.

- Frontend: React + Vite (`apps/frontend`)
- Backend: NestJS + Prisma (`apps/backend`)
- Database: PostgreSQL
- Object storage: MinIO

Default local ports:
- Frontend: `5173` (host) -> Nginx `80` (container)
- Backend API: `3000`
- PostgreSQL: `5432`
- MinIO API: `9000`
- MinIO Console: `9001`

## Backend Module Map

- `auth`: login/refresh/logout, JWT strategy/guards
- `project`: project CRUD and lifecycle transitions
- `phase`: phase activation/block/unblock/complete and phase field updates
- `approval`: governance approvals and decisions
- `milestone`: milestone tracking per phase
- `expenses`: expense lifecycle and project expense reads
- `document`: project documents
- `support-event`: operational support events
- `build`: build dashboard, insights, risk analysis, close request, copilot
- `skill`: skill catalog/execution with tool governance
- `memory`: project memory storage/retrieval
- `ai-profile`: active AI profile and change log
- `phase-ai` + `ai`: AI orchestration and provider integration

## Access Control Model

Global guards in `AppModule`:
- `JwtAuthGuard` (authn)
- `RolesGuard` (role gate)
- `ProjectScopedMutationGuard` (fail-closed project mutation ownership)

Project access policy behavior:
- `ADMIN`: global read/mutate access
- `OWNER`: read/mutate only on owned projects
- `MEMBER`: no privileged project read/mutate paths

## AI Pipeline (High Level)

1. Request enters skill/AI endpoint.
2. Role + ownership checks run.
3. Phase/project context is assembled.
4. Allowed tools are validated (skill, phase, active profile).
5. Provider call executes (`deterministic`, `openai`, or `anthropic`).
6. Audit and memory artifacts are persisted.

## Frontend Functional Areas

Primary user views include:
- Projects overview and detail
- Governance flow (IDEA/ANALYSIS/PMV)
- Approvals
- Build workspace
- Skills and memory interactions
- AI profile administration

## Data and Boot Flow

Backend container startup:
1. Wait for Postgres reachability
2. Apply migrations (`prisma migrate deploy`)
3. Run seed (`prisma db seed`)
4. Start Nest app

Seed safety:
- Seed runs only when DB is empty.
- Seed requires explicit `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` for first bootstrap.
- Existing identities are not reset during restarts.