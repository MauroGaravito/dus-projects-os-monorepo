# Development

## Prerequisites

- Node.js 20.x
- npm 10.x
- Docker Desktop

## Install

From repo root:
```bash
npm install
```

## Local Run

Full stack:
```bash
docker compose up --build -d
```

Backend only (without frontend container):
```bash
docker compose up --build -d backend postgres minio
```

## Workspace Commands

From root:
```bash
npm run dev
npm run build
npm run test
npm run lint
```

Backend:
```bash
npm --workspace apps/backend run test
npm --workspace apps/backend run build
npm --workspace apps/backend run prisma:migrate:status
```

Frontend:
```bash
npm --workspace apps/frontend run build
npm --workspace apps/frontend run dev
```

## Common Verification Commands

```bash
git status
git branch --show-current
npm install
npm --workspace apps/backend test
npm --workspace apps/backend run build
npm --workspace apps/frontend run build
```

## Developer Workflow

1. Branch from target base.
2. Make minimal scoped changes.
3. Run backend tests and builds.
4. Run frontend build.
5. Update docs when behavior or operations change.
6. Commit with clear scope-focused message.

## Notes

- Domain logic changes require test updates and docs updates together.
- For documentation-only branches, avoid changing endpoints or business rules.