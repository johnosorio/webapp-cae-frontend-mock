# P-01 · Homologación de proveedor y asignación de riesgo

## P-01 · Homologación de proveedor y asignación de riesgo

| Campo           | Valor |
|-----------------|-------|
| ID              | P-01  |
| Actor principal | Sistema (CRON BJ-P01) / Técnico PRL (ajuste manual) |
| Trigger         | Proveedor homologado en Portal de Proveedores (ACT-A03) → CRON BJ-P01 o carga inicial invoca IN-I01 |
| Precondiciones  | Proveedor registrado y homologado en Portal de Proveedores con nivel de riesgo asignado (RK-P01). CAT-D01 con tipos documentales activos. |
| Postcondición   | RK-D01 creado/actualizado en CAE. Herencia propagada a RK-D02 (contrato) y RK-D03 (trabajador). RK-D04 (vehículo) con paquete fijo de 3 docs. RK-D05 registra el cambio. Cálculo de documentación (P-02) listo para ejecutar. |
| APIs usadas     | IN-I01 (consulta proveedores + nivel de riesgo), OUT-O03 (niveles de riesgo), OUT-O11 (asociación nivel riesgo proveedor/contrato/trabajador), OUT-O12 (histórico) |
| Capacidades     | CAP-RK-01 (ingesta riesgo proveedor), CAP-RK-02 (herencia riesgo contrato), CAP-RK-03 (herencia riesgo trabajador), CAP-RK-04 (paquete fijo vehículo), CAP-RK-05 (histórico cambios riesgo) |

---

## Tabla de pasos (happy path)

| #  | Nodo      | Arista          | Acción                                                                                     | Actor               |
|----|-----------|-----------------|--------------------------------------------------------------------------------------------|---------------------|
| 1  | ACT-A03   | RK-01           | Portal de Proveedores homologa al proveedor y define el nivel de riesgo inicial             | Portal Proveedores  |
| 2  | RK-P01    | RK-02           | CAE recibe el nivel de riesgo del proveedor desde el Portal (RK-P01 confirma homologación)  | Sistema             |
| 3  | IN-I01    | RK-D04          | CRON BJ-P01 ejecuta la consulta paginada de proveedores y nivel de riesgo vía IN-I01       | Sistema (CRON)      |
| 4  | RK-D01    | —               | CAE registra el riesgo de proveedor (RK-D01): nivel base, origen Portal de Proveedores      | Sistema             |
| 5  | RK-D01    | RK-03 · hereda  | Herencia automática: RK-D02 (contrato) hereda el nivel de riesgo de RK-D01                 | Sistema             |
| 6  | RK-D02    | RK-04 · hereda  | Herencia automática: RK-D03 (trabajador) hereda el nivel de riesgo de RK-D02               | Sistema             |
| 7  | RK-D01    | RK-D01          | RK-D04 (vehículo) recibe paquete fijo de 3 documentos; no hereda nivel de riesgo           | Sistema             |
| 8  | RK-D01    | RK-D02          | RK-D05 registra el cambio: origen Portal, usuario sistema, fecha y motivo                  | Sistema             |
| 9  | RK-D01    | OUT-D07         | Niveles de riesgo expuestos vía OUT-O03 (consulta externa)                                  | Sistema             |
| 10 | RK-D01    | OUT-D08         | Asociación nivel riesgo proveedor/contrato/trabajador publicada vía OUT-O11                 | Sistema             |
| 11 | BJ-P02    | BJ-D01          | BJ-P02 notifica a CLC-D01 que debe recalcular documentación requerida (ver P-02)           | Sistema             |

---

## Flujos alternativos

| Paso | Nodo    | Flujo              | Siguiente   | Vista                                  | Descripción |
|------|---------|--------------------|-------------|----------------------------------------|-------------|
| 3    | RK-P01  | :error             | IN-I01      | Pantalla de error / log sistema        | Portal de Proveedores no responde al invocar IN-I01. El sistema registra el error y reintenta en el siguiente ciclo CRON. Estado: PENDIENTE (Q44). |
| 5    | RK-D02  | :adjust            | OUT-O11     | Vista ajuste nivel riesgo contrato     | Técnico PRL ajusta manualmente el nivel de riesgo del contrato (RK-D02) via OUT-O11, desvinculándolo temporalmente de la herencia automática de RK-D01. |
| 6    | RK-D03  | :inherit_error     | RK-D03      | Vista error validación herencia        | Conflicto de herencia: el contrato (RK-D02) no tiene nivel de riesgo válido cuando se intenta propagar a RK-D03. El sistema genera un error de validación y bloquea la propagación hasta resolución manual. |

---

## Tests

| ID                             | Proceso | Nodo    | Flujo          | Tipo      | Actor               | Precondición                                                                 | Descripción |
|--------------------------------|---------|---------|----------------|-----------|---------------------|------------------------------------------------------------------------------|-------------|
| T-P-01-RK-D01-happy-01        | P-01    | RK-D01  | happy          | E2E       | Sistema (CRON)      | Proveedor homologado en Portal Proveedores con nivel de riesgo asignado      | Verificar que IN-I01 ingesta correctamente el proveedor y CAE crea RK-D01 con el nivel de riesgo del Portal |
| T-P-01-RK-D02-happy-01        | P-01    | RK-D02  | happy          | E2E       | Sistema             | RK-D01 creado con nivel de riesgo válido                                     | Verificar que RK-D02 hereda automáticamente el nivel de riesgo de RK-D01 tras la ingesta |
| T-P-01-RK-D03-happy-01        | P-01    | RK-D03  | happy          | E2E       | Sistema             | RK-D02 con nivel de riesgo heredado válido                                   | Verificar que RK-D03 hereda automáticamente el nivel de riesgo de RK-D02 |
| T-P-01-RK-D04-happy-01        | P-01    | RK-D04  | happy          | E2E       | Sistema             | RK-D01 creado. Vehículo asociado al proveedor                                | Verificar que RK-D04 recibe paquete fijo de exactamente 3 documentos y no hereda nivel de riesgo |
| T-P-01-RK-D05-happy-01        | P-01    | RK-D05  | happy          | Integración | Sistema            | RK-D01 creado/actualizado                                                    | Verificar que RK-D05 registra el cambio con origen Portal, usuario sistema, fecha y motivo correctos |
| T-P-01-RK-P01-error-01        | P-01    | RK-P01  | :error         | E2E       | Sistema (CRON)      | Portal de Proveedores no disponible (simulado)                               | Verificar que cuando IN-I01 devuelve error, el sistema lo registra en logs y no crea RK-D01 parcial; el CRON reintentará en el siguiente ciclo |
| T-P-01-RK-D02-adjust-01       | P-01    | RK-D02  | :adjust        | E2E       | Técnico PRL         | RK-D01 y RK-D02 creados con herencia automática                              | Verificar que Técnico PRL puede ajustar manualmente el nivel de riesgo de RK-D02 via OUT-O11 y el cambio se registra en RK-D05 |
| T-P-01-RK-D02-adjust-02       | P-01    | RK-D02  | :adjust        | E2E       | Técnico PRL         | RK-D02 en modo ajuste manual activo                                          | Verificar que al cancelar el ajuste manual, RK-D02 recupera el nivel heredado de RK-D01 sin modificar RK-D05 |
| T-P-01-RK-D03-inherit_error-01| P-01    | RK-D03  | :inherit_error | Integración | Sistema            | RK-D02 sin nivel de riesgo válido (estado inconsistente)                     | Verificar que el sistema genera error de validación y bloquea la propagación de herencia a RK-D03 hasta que RK-D02 tenga nivel válido |

---

## Notas

1. **Q44 pendiente**: El flujo de error cuando IN-I01 no responde (Portal de Proveedores caído) está pendiente de definición de comportamiento de reintento y notificación al administrador.
2. **Vehículo sin nivel de riesgo**: RK-D04 aplica siempre el paquete fijo de 3 documentos independientemente del nivel de riesgo del proveedor. Esta es una decisión de negocio confirmada.
3. **Herencia RK-D02 → ajuste PRL**: Cuando Técnico PRL ajusta manualmente RK-D02, el sistema debe marcar el contrato como "nivel ajustado manualmente" para evitar que un recálculo automático posterior sobreescriba el ajuste sin advertencia.
4. **Continuación en P-02**: El paso 11 (BJ-P02 → CLC-D01) es el punto de enlace con el proceso P-02 (Cálculo de documentación requerida). Este proceso (P-01) garantiza que los niveles de riesgo estén correctamente asignados antes de que P-02 calcule los documentos exigibles.
5. **Fuente maestra**: ACT-A03 (Portal de Proveedores) es la fuente maestra del nivel de riesgo. CAE no puede modificar el nivel de riesgo a nivel de proveedor (RK-D01); solo puede ajustar a nivel de contrato (RK-D02) y trabajador queda sujeto a la herencia de contrato.
