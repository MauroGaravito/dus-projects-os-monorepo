# Repository Evaluation

## Repo Health Score
**B (Good, controlled-production capable, still operationally fragile)**

Short justification:
- Core governance and authorization controls are now fail-closed for project-scoped mutations and owner read isolation.
- Backend tests and builds are passing consistently.
- Documentation and operational consistency needed consolidation, and local Docker ergonomics still require cleanup to reduce startup conflicts.

## Strengths (Top 5)
1. Strong authorization model with global guards (`JwtAuthGuard`, `RolesGuard`, `ProjectScopedMutationGuard`) and fail-closed ownership checks.
2. Clear role model in backend (`ADMIN`, `OWNER`, `MEMBER`) with service-layer actor enforcement on sensitive mutations.
3. Read isolation controls for owner-scoped data across core project workflows.
4. Solid automated coverage baseline in backend (unit + HTTP e2e, including ownership enforcement scenarios).
5. Deterministic container startup flow (`wait-for-postgres` -> migrations -> seed -> app boot) with healthcheck support.

## Risks (Top 10)
1. **P0**: Compose environment conflicts can block startup (host port collisions and legacy container naming conflicts in local environments).
2. **P1**: Root and backend compose files duplicate service definitions and can cause operator confusion if run inconsistently.
3. **P1**: `.env.example` used insecure placeholder conventions and omitted required seed identity variables (documentation mismatch risk).
4. **P1**: Remaining documentation fragmentation between root docs and `apps/backend/docs` can create onboarding and runbook mistakes.
5. **P1**: No explicit documented backup/restore routine in canonical docs before this refresh.
6. **P2**: Root engine requirement (`node >=20 <21`) is strict; users on newer Node versions will see warnings and possible drift.
7. **P2**: Frontend bundle warnings (large chunk and tooling warnings) remain operational noise.
8. **P2**: Security controls are strong in app code, but infra hardening guidance (rate limiting/headers/reverse proxy policy) is not yet formalized in runbooks.
9. **P2**: Legacy backend docs folder contains historical artifacts that can be mistaken for active contracts.
10. **P2**: No documented release checklist tying branch/tag freeze to repeatable verification outputs.

## Freeze Status
- Frozen release branch: `release/p1-formalization-local-rc`
- Frozen tag: `v1.0.0-controlled-production`
- Current docs branch for this audit/manual refresh: `docs/v1-user-manual-and-audit`

## Security Posture Summary
- **AuthZ**: Global guards active; mutation access is project-scoped and fail-closed.
- **Read isolation**: `OWNER` access is constrained to owned projects; `ADMIN` retains full read scope.
- **Secrets handling**: `JWT_SECRET` fail-fast enforced on backend startup; no runtime unsafe fallback.
- **Seed safety**: Seed now executes only on empty DB and requires explicit seed admin identity (`SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`), preventing credential drift on restart.

## Ops Posture Summary
- Primary local stack is root `docker-compose.yml` (backend `3000`, frontend `5173`, postgres `5432`, minio `9000/9001`).
- Backend health endpoint used by compose: `GET /auth/health`.
- Backend container startup applies migrations and seed before launching app.
- Environment setup must include DB URL, JWT secret, and seed identity values for first bootstrap.

## Testing Posture
- Current backend tests: 18 suites, 103 tests.
- Coverage includes:
  - Service-level business rules (project flow, phase, approvals, milestones, expenses, skills, memory, AI profile)
  - HTTP e2e for guard and ownership enforcement paths
  - Read/mutation isolation checks for owner/admin behavior
- Gaps:
  - End-to-end cross-service flows with real DB fixtures are still limited.
  - Frontend has build validation but no committed automated UI/e2e test suite in canonical workflow.

## Recommended Next 7 Days (Readiness-Only, No New Features)
1. Finalize and socialize canonical docs (this branch) and pin docs ownership.
2. Add a short release checklist template (`docs/CHANGELOG.md` + CI artifacts references).
3. Unify compose usage guidance and deprecate conflicting backend-local compose workflow in docs.
4. Add an operations quick script section for safe local reset, backup, and restore verification.
5. Add CI gate that verifies docs links and required env variable documentation consistency.
6. Add a one-page incident response runbook stub (auth failures, DB unreachable, seed failures).
7. Stabilize developer environment guidance around Node/npm versions and expected warnings.