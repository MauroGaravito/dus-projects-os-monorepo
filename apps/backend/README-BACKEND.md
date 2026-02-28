# Backend (NestJS + Prisma)

Backend de DUS Projects OS con reglas de gobernanza, BUILD workspace, skills por fase, memoria persistente y AI Personality Engine.

## Arranque rápido

Desde raíz del monorepo:

```bash
docker compose up --build -d backend postgres
```

API local: `http://localhost:3000`

## Variables importantes

Archivo: `apps/backend/.env`

```env
DATABASE_URL=postgresql://...
JWT_SECRET=...
AI_PROVIDER=deterministic|openai|anthropic
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4o-mini
ANTHROPIC_API_KEY=
ANTHROPIC_MODEL=claude-3-5-sonnet-latest
```

## Comandos útiles

```bash
npm run build
npm test
npm run prisma:migrate:status
npm run prisma:migrate:deploy
npm run prisma:seed
```

## Documentación canónica backend

- API: `apps/backend/docs/implementation/API.md`
- AI Integration: `apps/backend/docs/implementation/AI_EXECUTION_INTEGRATION_REPORT.md`
- Reglas globales: `docs/RULES.md`
- Operación local: `docs/OPERATIONS.md`

## Notas operativas

- No ejecutar workflows AI con tools no permitidos por skill/fase/profile.
- No se ejecuta skill crítica sin `user_approved=true`.
- El backend persiste auditoría y memoria por cada ejecución de skill exitosa.
