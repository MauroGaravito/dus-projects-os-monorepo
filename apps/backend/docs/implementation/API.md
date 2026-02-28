# API vigente (backend)

Base URL local: `http://localhost:3000`

## Auth

- `GET /auth/health`
- `POST /auth/login`
- `POST /auth/refresh`
- `POST /auth/logout`

## Projects

- `POST /projects`
- `GET /projects`
- `GET /projects/:id`
- `GET /projects/:id/pmv-readiness`
- `GET /projects/:id/idea`
- `POST /projects/:id/idea`
- `PATCH /projects/:id/idea`
- `GET /projects/:id/analysis`
- `POST /projects/:id/analysis`
- `PATCH /projects/:id/analysis`
- `POST /projects/:id/activate`
- `POST /projects/:id/hold`
- `POST /projects/:id/resume`
- `POST /projects/:id/cancel`
- `POST /projects/:id/close`
- `POST /projects/:id/time-entries`
- `GET /projects/:id/time-entries?phase=PMV|BUILD|...`

## Phases

- `POST /phases/:id/activate`
- `POST /phases/:id/complete`
- `POST /phases/:id/block`
- `POST /phases/:id/unblock`
- `PATCH /phases/:id`

## Approvals

- `GET /approvals?project_id=...&phase_id=...`
- `POST /approvals`
- `POST /approvals/:id/request`
- `POST /approvals/:id/approve`
- `POST /approvals/:id/reject`
- `POST /approvals/:id/cancel`

## Milestones

- `GET /milestones?project_id=...`
- `POST /milestones`
- `PATCH /milestones/:id`
- `POST /milestones/:id/complete`
- `POST /milestones/:id/block`
- `POST /milestones/:id/unblock`

## Build Workspace

- `GET /build/:projectId/dashboard`
- `GET /build/:projectId/insights`
- `POST /build/:projectId/report-draft`
- `POST /build/:projectId/risk-analysis`
- `POST /build/:projectId/close-request`
- `POST /build/:projectId/copilot`

## Skills

- `GET /skills?phase=IDEA|ANALYSIS|PMV|BUILD|SUPPORT`
- `GET /skills/:id`
- `GET /skills/audit?project_id=...&phase=...&skill_id=...`
- `GET /skills/:id/audit?project_id=...&phase=...`
- `POST /skills/:id/execute`

`POST /skills/:id/execute` body:

```json
{
  "project_id": "uuid",
  "phase": "BUILD",
  "inputs": { "change_window": "last_7_days" },
  "tools": ["openai"],
  "user_approved": true
}
```

## Memory

- `GET /memory?project_id=...&phase=IDEA|ANALYSIS|PMV|BUILD|SUPPORT`
- `POST /memory`
- `DELETE /memory/:id`

## AI Profiles

- `GET /ai-profiles`
- `POST /ai-profiles` (ADMIN)
- `PUT /ai-profiles/:id` (ADMIN)
- `POST /ai-profiles/:id/activate` (ADMIN)

## AI Phase Orchestration

- `GET /ai/phases/:projectId/capabilities?phase=...`
- `GET /ai/phases/:projectId/context?phase=...`
- `POST /ai/phases/:projectId/assist`

## Expenses

- `POST /expenses`
- `PATCH /expenses/:id`
- `POST /expenses/:id/approve`
- `POST /expenses/:id/reject`
- `POST /expenses/:id/pay`
- `GET /projects/:projectId/expenses`

## Documents

- `POST /documents`
- `GET /documents?project_id=...`
- `GET /documents/:id`
- `PATCH /documents/:id`
- `DELETE /documents/:id`

## Support Events

- `POST /support-events`
- `GET /support-events?project_id=...`
- `GET /support-events/:id`
- `PATCH /support-events/:id`
- `DELETE /support-events/:id`

## Users (ADMIN)

- `POST /users`
- `GET /users`
- `GET /users/:id`
- `PATCH /users/:id`

## Configuración AI por entorno

```env
AI_PROVIDER=deterministic|openai|anthropic
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4o-mini
ANTHROPIC_API_KEY=
ANTHROPIC_MODEL=claude-3-5-sonnet-latest
```
