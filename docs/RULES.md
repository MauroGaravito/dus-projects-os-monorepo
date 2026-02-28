# Reglas del sistema (vigentes)

## 1. Fuente de verdad

- El backend valida todas las transiciones y decisiones.
- El frontend solo captura datos y presenta respuestas.
- No se permite lógica crítica solo en UI.

## 2. Gobernanza de fases

- Orden de fases: `IDEA -> ANALYSIS -> PMV -> BUILD -> SUPPORT`.
- No se puede activar una fase sin completar la anterior.
- No se puede completar fase con bloqueos funcionales activos.

## 3. Approvals

- Los approvals se crean por tipo y fase válida.
- No se aprueba/rechaza fuera de estado `REQUESTED`.
- No se permite cerrar proyecto con approvals pendientes.

## 4. Reglas AI y Skills

- No hay ejecución de skill sin aprobación explícita del usuario cuando aplica.
- `user_approved=true` es obligatorio para ejecución controlada.
- Tools deben pasar triple validación:
  - allowlist del skill
  - allowlist por fase
  - allowlist del perfil AI activo
- Toda ejecución registra auditoría.

## 5. Memory Layer

- Memoria separada por proyecto y fase.
- Tipos de memoria: `STRATEGIC`, `OPERATIONAL`, `CONVERSATIONAL`.
- Prioridad de recuperación: `STRATEGIC > OPERATIONAL > CONVERSATIONAL`.
- No se mezcla memoria de fases futuras en fases tempranas.

## 6. AI Personality Engine

- Solo un perfil AI activo global.
- Cambios de perfil deben quedar auditados.
- Modificación/activación de perfil restringida a `ADMIN`.

## 7. Seguridad y consistencia

- Si una validación de dominio falla, la operación debe fallar explícitamente.
- No se permiten estados parcialmente aplicados para migraciones/seed/startup.
- Docker startup backend debe fallar si `prisma migrate deploy` falla.

## 8. Documentación y cambios

- Cambios de comportamiento deben reflejarse en docs canónicos.
- Documentación duplicada u obsoleta debe eliminarse.
