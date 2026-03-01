# Operations

## Scope

This runbook is for local controlled-production style operations.

## Prerequisites

- Docker Desktop
- Node.js 20.x
- npm 10.x

## Environment Setup

1. Copy env template:
```bash
copy apps\\backend\\.env.example apps\\backend\\.env
```

2. In `apps/backend/.env`, set required values:
- `JWT_SECRET` (required)
- `DATABASE_URL`
- `SHADOW_DATABASE_URL`
- `SEED_ADMIN_EMAIL` (required only for empty DB seed)
- `SEED_ADMIN_PASSWORD` (required only for empty DB seed)

## Start/Stop

Start full stack from repo root:
```bash
docker compose up --build -d
```

Stop stack:
```bash
docker compose down
```

Reset volumes (destructive local reset):
```bash
docker compose down -v
```

## Health and Logs

Backend health endpoint:
- `GET http://localhost:3000/auth/health`

Check service status:
```bash
docker compose ps
```

Tail backend logs:
```bash
docker compose logs -f backend
```

Tail all logs:
```bash
docker compose logs -f
```

## Migrations and Seed

Container startup executes:
1. wait-for-postgres
2. `prisma migrate deploy`
3. `prisma db seed`
4. app boot

Manual commands:
```bash
docker compose exec backend npm run prisma:migrate:status
docker compose exec backend npm run prisma:migrate:deploy
docker compose exec backend npm run prisma:seed
```

Expected seed behavior:
- If DB has users/projects: seed prints `Seed skipped: database is not empty.`
- If DB is empty and seed identity vars are missing: seed fails safely.

## Backup / Restore (Local)

Backup Postgres:
```bash
docker compose exec postgres pg_dump -U dus -d dus_projects_os > backup.sql
```

Restore Postgres (from host file):
```bash
docker compose exec -T postgres psql -U dus -d dus_projects_os < backup.sql
```

## Troubleshooting

### Docker won’t start (port conflicts)
- Check active ports: `docker ps`
- Stop conflicting containers/services using ports `3000`, `5173`, `5432`, `9000`, `9001`.

### Backend fails on startup
- Validate env values in `apps/backend/.env`.
- Check `docker compose logs backend` for migration or seed errors.
- Ensure Postgres service is healthy.

### 403 responses for OWNER
- OWNER can access only owned project resources by design.
- Verify ownership and authenticated user identity.

### Login issues
- Confirm seeded admin exists (only if DB was empty and seed identity env vars were set).
- Validate JWT config and backend health endpoint.