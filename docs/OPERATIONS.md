# Operación local

## 1. Requisitos

- Docker Desktop
- Node 20.x
- npm 10.x

## 2. Levantar stack completo

```bash
docker compose up --build -d
```

Servicios:
- Frontend: `http://localhost:5173`
- Backend: `http://localhost:3000`
- Postgres: `localhost:5432`

## 3. Reinicio limpio

```bash
docker compose down -v
docker compose up --build -d
```

## 4. Migraciones y seed

El backend ejecuta startup en orden:
1. espera postgres
2. `prisma migrate deploy`
3. `prisma db seed`
4. inicia NestJS

Comandos manuales (si necesitas diagnóstico):

```bash
docker compose exec backend npm run prisma:migrate:status
docker compose exec backend npm run prisma:migrate:deploy
docker compose exec backend npm run prisma:seed
```

## 5. Configuración AI

Editar `apps/backend/.env`:

```env
AI_PROVIDER=openai
OPENAI_API_KEY=tu_api_key
OPENAI_MODEL=gpt-4o-mini
```

Aplicar cambio:

```bash
docker compose up --build -d backend
```

## 6. Validación rápida

1. Login: `admin@dusos.local / Admin123!`
2. Entrar a proyecto en BUILD.
3. Ejecutar skill con aprobación explícita marcada.
4. Verificar:
   - output AI en UI
   - audit en skills
   - memoria operacional persistida

## 7. Troubleshooting

- Si sale fallback AI: revisar `AI_PROVIDER` y API key.
- Si falla startup backend: revisar logs de migración.
- Si UI no refleja cambios: reconstruir frontend con `docker compose up --build -d frontend`.
