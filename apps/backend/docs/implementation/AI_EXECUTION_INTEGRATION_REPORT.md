# AI Execution Integration Report

## 1. Alcance

Integración AI formal para:
- asistencias por fase
- ejecución de skills
- memoria persistente por proyecto/fase
- personalidad AI configurable
- auditoría completa de invocaciones

## 2. Proveedores soportados

Configuración por entorno:

```env
AI_PROVIDER=deterministic|openai|anthropic
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4o-mini
ANTHROPIC_API_KEY=
ANTHROPIC_MODEL=claude-3-5-sonnet-latest
```

Comportamiento:
- `deterministic`: fallback estructurado sin llamada externa
- `openai`: llamada a Chat Completions
- `anthropic`: llamada a Messages API

## 3. Skills por fase

### IDEA
- `validate_problem_clarity`
- `identify_hidden_risks`
- `refine_value_proposition`

### ANALYSIS
- `generate_risk_matrix`
- `cost_complexity_tradeoff`
- `feasibility_summary`

### PMV
- `scope_consistency_check`
- `acceptance_criteria_audit`
- `budget_exposure_analysis`
- `readiness_narrative`

### BUILD
- `weekly_execution_report`
- `change_impact_analysis`
- `risk_escalation_alert`
- `final_delivery_readiness_check`

### SUPPORT
- `incident_pattern_detection`
- `root_cause_draft`

## 4. Pipeline de ejecución de skill

1. Validar skill y fase actual del proyecto.
2. Validar aprobación explícita (`user_approved`) cuando corresponda.
3. Validar tools permitidos por:
   - skill
   - capacidades de fase
   - perfil AI activo
4. Construir contexto acumulado del proyecto.
5. Recuperar memoria relevante por fase/prioridad.
6. Recuperar salidas previas exitosas.
7. Construir prompt final con profile + contexto + plantilla skill.
8. Ejecutar LLM.
9. Persistir:
   - `SkillInvocationAudit`
   - `ProjectMemory` (operational)
   - `SkillExecutionMemoryLink`

## 5. Memory Architecture

Modelo `ProjectMemory`:
- `project_id`
- `phase`
- `memory_type` (`STRATEGIC`, `OPERATIONAL`, `CONVERSATIONAL`)
- `content` (JSON)
- `summary`

Estrategia:
- filtrado por fase (no contaminar fases tempranas con datos de fases posteriores)
- prioridad de recuperación:
  - `STRATEGIC`
  - `OPERATIONAL`
  - `CONVERSATIONAL`
- auto-summarization para payloads extensos

## 6. AI Personality Engine

Modelo `AiProfile`:
- `tone`
- `decision_style` (`CONSERVATIVE`, `BALANCED`, `AGGRESSIVE`)
- `risk_tolerance` (0-100)
- `verbosity` (`SHORT`, `STANDARD`, `DETAILED`)
- `allowed_tools`
- `system_prompt_template`
- `active`

Reglas:
- solo un perfil activo global
- cambios auditados en `AiProfileChangeLog`
- modificación/activación restringida a ADMIN

## 7. Seguridad

- Sin `user_approved=true`, no se ejecuta skill protegida.
- Tools prohibidos retornan error.
- Backend mantiene el control de reglas y estado.
- AI no aplica transiciones críticas por sí sola.

## 8. Endpoints relevantes

- Skills: `GET /skills`, `GET /skills/:id`, `POST /skills/:id/execute`, `GET /skills/audit`
- Memory: `GET /memory`, `POST /memory`, `DELETE /memory/:id`
- AI Profiles: `GET /ai-profiles`, `POST|PUT|activate` (ADMIN)
- Phase AI: `GET /ai/phases/:projectId/context`, `POST /ai/phases/:projectId/assist`

## 9. Ejemplo de ejecución

```json
POST /skills/{id}/execute
{
  "project_id": "3af8b25f-3d63-48ee-9f65-2f3b09622270",
  "phase": "BUILD",
  "inputs": {
    "change_window": "last_7_days"
  },
  "tools": ["openai"],
  "user_approved": true
}
```

```json
{
  "skill_id": "uuid",
  "skill_name": "change_impact_analysis",
  "phase": "BUILD",
  "output": { "summary": "...", "risks": [] },
  "audit_id": "uuid"
}
```

## 10. Integraciones futuras (hooks listos)

- email sender para stakeholder updates
- whatsapp notification stub
- calendar sync stub

No están automatizadas; son puntos de extensión controlados.
