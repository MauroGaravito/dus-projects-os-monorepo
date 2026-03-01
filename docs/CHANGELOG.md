# Changelog

## v1.0.0-controlled-production (2026-03-01)

### Freeze
- Release branch frozen: `release/p1-formalization-local-rc`
- Release tag frozen: `v1.0.0-controlled-production`

### Security and Governance Baseline
- Fail-closed global project-scoped mutation guard active.
- Service-layer actor enforcement on project-sensitive mutations.
- Owner read isolation enforced across key read surfaces.
- `JWT_SECRET` fail-fast startup enforcement active.
- Seed safety hardened to avoid identity drift on restart.

### Local RC Notes
- Backend tests and builds validated in local RC flow.
- Frontend production build validated.
- Docker startup health endpoint: `/auth/health`.

## docs/v1-user-manual-and-audit (2026-03-01)

### Documentation Refresh
- Canonical docs set consolidated under `docs/`.
- Added `docs/EVALUATION.md`.
- Added `docs/USER_MANUAL.md` for non-technical Admin/Owner users.
- Added `docs/SECURITY.md`, `docs/DEVELOPMENT.md`, and `docs/GLOSSARY.md`.
- Archived superseded docs to `docs/archive/` with rationale.