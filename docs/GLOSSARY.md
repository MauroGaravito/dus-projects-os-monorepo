# Glossary

## Project
A managed delivery initiative tracked through governance phases.

## Phase
A lifecycle stage of a project: `IDEA`, `ANALYSIS`, `PMV`, `BUILD`, `SUPPORT`.

## Approval
A formal governance decision record (for example `GO_NO_GO`, `SCOPE_APPROVAL`, `BUDGET_APPROVAL`, `FINAL_DELIVERY_APPROVAL`).

## Skill
A controlled AI-assisted task template executed with policy-validated tools and audit logging.

## Memory
Persistent project context entries (strategic, operational, conversational) used to improve AI continuity.

## Build Workspace
Operational area focused on BUILD execution: milestones, risk, reporting, close readiness.

## Owner (business)
The person accountable for a project outcome.

## `OWNER` (system role)
Backend role value that grants access only to projects owned by the authenticated user.

## Admin / `ADMIN`
System role with full cross-project read/write governance authority.

## Read Isolation
Security rule where `OWNER` users can only read records tied to projects they own.

## Mutation Guard
Global backend guard that blocks project-scoped mutations unless ownership/role checks pass.

## Seed
Initial data bootstrap process executed by Prisma. Current policy runs only when DB is empty.