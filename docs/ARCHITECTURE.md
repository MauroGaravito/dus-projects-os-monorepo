# Architecture

## System Overview

DUS Projects OS is a monorepo that combines a governance-focused backend API, a React frontend, and local infrastructure services.

- Frontend: React + Vite (`apps/frontend`)
- Backend: NestJS + Prisma (`apps/backend`)
- Database: PostgreSQL
- Object storage: MinIO

Default local ports from root compose:
- Frontend: `5173` (host) -> Nginx `80` (container)
- Backend API: `3000`
- PostgreSQL: `5432`
- MinIO API: `9000`
- MinIO Console: `9001`

## Backend Modules

- `auth`: authentication, JWT strategy, health endpoint
- `project`: project lifecycle and ownership-scoped operations
- `phase`: phase transitions and phase field updates
- `approval`: approval requests and decisions
- `milestone`: phase/build milestone tracking
- `expenses`: expense recording and state changes
- `document`: project document management
- `support-event`: support timeline events
- `build`: build dashboard, risks, close request flows
- `skill`: skill catalog and execution governance
- `memory`: project memory storage and retrieval
- `ai-profile`: active AI profile and profile history
- `ai` / `phase-ai`: provider orchestration and phase-scoped AI interactions

## Frontend Areas

Main product surfaces include:
- project listing and detail views
- phase progression and governance workflow
- approvals and audit history views
- build workspace for milestones and delivery status
- skills and memory interaction screens
- AI profile administration pages

## Access Control Model

Global guards are registered in backend app bootstrap:
- `JwtAuthGuard`
- `RolesGuard`
- `ProjectScopedMutationGuard`

Access behavior:
- `ADMIN`: full read and mutation scope
- `OWNER`: read and mutate only for owned projects
- `MEMBER`: limited access, no privileged owner/admin scope

Read-side enforcement is centralized by `ProjectAccessPolicy`; mutation enforcement is fail-closed for project-scoped routes.

## AI Pipeline (High-Level)

1. Request enters skill or AI endpoint.
2. AuthN/AuthZ and ownership checks run.
3. Phase/project context is resolved.
4. Tool permissions are validated against profile and phase rules.
5. Provider call executes (`deterministic`, `openai`, `anthropic`).
6. Outputs and relevant artifacts are persisted for traceability.

## Runtime Boot Flow

Backend container startup sequence:
1. Wait for PostgreSQL readiness.
2. Apply DB migrations (`prisma migrate deploy`).
3. Run seed (`prisma db seed`).
4. Start NestJS app.

Seed policy:
- Runs only when the database is empty.
- Requires `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` on first bootstrap.
- Does not overwrite existing identities on restart.
