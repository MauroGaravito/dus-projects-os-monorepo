# Frontend (React + Vite)

UI de DUS Projects OS para gobernanza y ejecución BUILD con soporte AI.

## Capacidades actuales

- flujo de proyecto por fases
- approvals y transiciones
- PMV readiness
- Build Workspace
- Skill panel por fase
- Memory viewer
- AI profile panel
- navegación lateral contextual por proyecto
- vistas segmentadas por módulo (`overview/governance/approvals/ai` y `dashboard/execution/delivery/intelligence`)
- widgets ejecutivos (KPI + medidores radiales)

## Variables

Archivo: `apps/frontend/.env`

```env
VITE_API_URL=http://localhost:3000
```

## Ejecutar local

Desde raíz del monorepo:

```bash
docker compose up --build -d frontend backend
```

UI: `http://localhost:5173`

## Contratos y reglas

- API backend: `apps/backend/docs/implementation/API.md`
- reglas globales: `docs/RULES.md`
- arquitectura: `docs/architecture.md`

## Importante

- La UI no debe decidir reglas de negocio.
- Si una acción falla, mostrar mensaje backend y no duplicar lógica crítica.
