# Documentación centralizada

Este índice define qué documentos están vigentes y cuáles son canónicos.

## Canónicos (fuente de verdad)

1. `README.md` (raíz): visión general y arranque rápido.
2. `docs/RULES.md`: reglas funcionales, seguridad y gobernanza.
3. `docs/architecture.md`: arquitectura actual del sistema.
4. `docs/OPERATIONS.md`: operación local, Docker, troubleshooting.
5. `apps/backend/docs/implementation/API.md`: contrato HTTP vigente.
6. `apps/backend/docs/implementation/AI_EXECUTION_INTEGRATION_REPORT.md`: diseño AI end-to-end.

## Convención de actualización

Cuando cambie el comportamiento del sistema:

1. Actualizar primero documento canónico correspondiente.
2. Actualizar `README.md` raíz si afecta instalación/uso.
3. Eliminar o ajustar cualquier documento que quede duplicado.

## Política de obsolescencia

- Documentos históricos o duplicados no se mantienen.
- Si un documento no agrega valor operativo/técnico actual, se elimina.
- El schema Prisma y el código backend prevalecen ante cualquier texto inconsistente.
