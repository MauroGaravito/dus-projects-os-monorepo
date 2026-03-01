# DUS Projects OS Monorepo

DUS Projects OS is a governance-first project execution platform.

It combines:
- Backend API: NestJS + Prisma + PostgreSQL
- Frontend app: React + Vite (served by Nginx in Docker)
- Object storage: MinIO
- Monorepo tooling: npm workspaces + Turborepo

## Quickstart (Local)

Prerequisites:
- Node.js 20.x (repo engine target: `>=20 <21`)
- npm 10.x
- Docker Desktop

1. Install dependencies:
```bash
npm install
```

2. Copy backend env and set required values:
```bash
copy apps\\backend\\.env.example apps\\backend\\.env
```
Set at minimum in `apps/backend/.env`:
- `JWT_SECRET`
- `DATABASE_URL` / `SHADOW_DATABASE_URL`
- `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` (required only for empty DB bootstrap)

3. Start stack:
```bash
docker compose up --build -d
```

4. Open:
- Frontend: `http://localhost:5173`
- Backend health: `http://localhost:3000/auth/health`

## Repo Map

- `apps/backend`: API, domain rules, Prisma schema/migrations, seed
- `apps/frontend`: SPA UI
- `packages/config`: shared config package
- `packages/types`: shared types package
- `docs`: canonical project documentation

## Canonical Docs

- [Documentation Index](docs/README.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Operations](docs/OPERATIONS.md)
- [Security](docs/SECURITY.md)
- [Development](docs/DEVELOPMENT.md)
- [User Manual](docs/USER_MANUAL.md)
- [Evaluation](docs/EVALUATION.md)
- [Changelog](docs/CHANGELOG.md)
- [Glossary](docs/GLOSSARY.md)

## Freeze Status

- Release branch: `release/p1-formalization-local-rc`
- Release tag: `v1.0.0-controlled-production`