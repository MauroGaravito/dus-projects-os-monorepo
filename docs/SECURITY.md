# Security

## Identity and Roles

System roles (database-backed):
- `ADMIN`: full project visibility and mutation authority.
- `OWNER`: visibility and mutation authority only for owned projects.
- `MEMBER`: limited access, not privileged for owner-scoped operations.

## Authorization Model

Global guards are registered in backend app bootstrap:
- `JwtAuthGuard`
- `RolesGuard`
- `ProjectScopedMutationGuard`

Mutation protection:
- Project-scoped mutating routes are fail-closed by global guard + ownership resolution.
- Service layer enforces actor identity for sensitive mutations.

Read isolation:
- `OWNER` reads are constrained to owned projects.
- `ADMIN` reads remain global.
- Access enforcement is centralized by `ProjectAccessPolicy` and applied across project/approval/milestone/memory/build/AI read paths.

## JWT Policy

- `JWT_SECRET` is mandatory.
- Backend fails fast at startup if `JWT_SECRET` is missing.
- No runtime fallback secrets are permitted.

## Secrets Handling

- Never commit live keys or credentials.
- `.env.example` is template-only.
- Real secrets belong only in local `.env` / secure secret managers.

## Seed Policy

- Seed runs only on empty database.
- Seed requires explicit `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD`.
- Existing users/projects are not modified by restart seeding.
- This prevents identity drift and accidental credential reset.

## Operational Security Notes

- Keep Docker host ports restricted to local trusted environment.
- Use strong unique `JWT_SECRET` values.
- Avoid sharing seeded admin credentials.
- Rotate credentials when moving beyond local environments.