# User Manual

## What This App Is

DUS Projects OS helps Admins and Owners run projects with clear governance.

It is designed to:
- keep project work structured by phase,
- enforce approvals at the right time,
- track delivery execution,
- keep a useful memory and audit trail of AI-assisted work.

## Roles

### Admin
Can see and manage all projects and make system-wide decisions.

Typical abilities:
- approve/reject approvals,
- manage users,
- view all project data,
- manage AI profile settings.

### Owner
Can work on projects they own.

Typical abilities:
- create/update owned project content,
- move owned projects through phases (when rules are met),
- request approvals,
- use skills, memory, build workspace, documents, support events, and expenses for owned projects.

## First-Time Use

1. Open the app in your browser: `http://localhost:5173`.
2. Log in with your assigned credentials.
3. Open or create a project.
4. Complete required fields in `IDEA`.
5. Move to `ANALYSIS`, then `PMV`, then `BUILD`, then `SUPPORT` as rules allow.
6. Use approvals whenever requested by the workflow.

## Using Skills

Skills are guided AI tasks for a specific phase.

How to use safely:
1. Open the project and phase context.
2. Choose a skill.
3. Review required inputs.
4. Confirm approval when prompted.
5. Run the skill.
6. Review output and save decisions.

Important:
- Skills are policy-controlled.
- Tool usage is restricted by phase and profile rules.
- Results are logged for audit.

## Memory and AI Profile

### Memory
Memory stores important project context so AI responses stay consistent over time.

Do:
- keep entries concise and factual,
- use memory for decisions, constraints, and key context.

Do not:
- store secrets,
- store unrelated personal data.

### AI Profile
AI Profile controls tone/decision style/tool policy.

Guidance:
- update profile deliberately,
- log why changes were made,
- avoid frequent unnecessary changes during critical delivery windows.

## Common Workflows

### 1) Create Project -> Finish IDEA -> Move to ANALYSIS
1. Create project with required fields.
2. Fill IDEA content (problem, initial idea, early risks).
3. Ensure project is in correct state.
4. Activate/complete phases in allowed order.
5. Move into ANALYSIS once IDEA requirements are met.

### 2) Request Approval -> Approve/Reject -> Understand Audit Trail
1. Owner creates approval request with summary and snapshot.
2. Approval moves to `REQUESTED`.
3. Admin reviews and approves/rejects.
4. Decision is recorded with actor and timestamp.
5. Use approval history as official governance audit trail.

### 3) Use Build Workspace for Delivery
1. Enter BUILD phase.
2. Track milestones and blockers.
3. Review insights/risk outputs.
4. Prepare close request when requirements are complete.
5. Confirm final delivery approval before closure actions.

### 4) Upload and Manage Documents / Support Events
1. Open project context.
2. Add document or support event tied to the project.
3. Update entries as work evolves.
4. Use these records for operational traceability and handover.

### 5) Track Expenses
1. Create expense linked to project (and phase if needed).
2. Keep category/description clear.
3. Approve/reject/pay according to project process.
4. Use project expense listing for budget tracking.

## Troubleshooting

### I can’t log in
- Check email/password.
- Confirm account is active.
- Confirm backend is healthy: `http://localhost:3000/auth/health`.

### I get 403 Forbidden
- If you are an Owner, verify you are assigned to that project.
- Some actions are Admin-only (for example approval decisions).

### AI is not responding
- Check provider settings (`AI_PROVIDER`, API keys) in backend env.
- Retry after confirming backend logs show no provider errors.

### Docker won’t start
- Check for port conflicts on `3000`, `5173`, `5432`, `9000`, `9001`.
- Stop conflicting containers and restart stack.

## Safety Checklist

Before running sensitive work:
- Do not paste secrets into skill prompts or memory.
- Use only project-relevant data.
- Confirm you are in the correct project before mutating records.
- Review approvals before final decisions.
- Keep decision comments factual and auditable.
