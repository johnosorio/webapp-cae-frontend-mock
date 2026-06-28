# P-06 · Generación y visualización de alertas

## P-06 · Generación y visualización de alertas

| Campo           | Valor |
|-----------------|-------|
| ID              | P-06  |
| Actor principal | Sistema (worker automático) / ACT-A01 (visualización) |
| Trigger         | Evento de cambio de estado documental: FIL-S04 entra en ventana T-X (Tipo 1), CLC-D01 detecta documento faltante (Tipo 2), FIL-S06 (documento vencido, Tipo 3) |
| Precondiciones  | Catálogo de documentos requeridos configurado (CAT-D03 con ventana T-X definida); documentos en estado FIL-S04 o FIL-S06; cálculo de documentos requeridos ejecutado (CLC-D01) |
| Postcondición   | Alerta generada (AL-P01, AL-P02 o AL-P03) visible en AL-V01 agrupada por proveedor/contrato/trabajador/vehículo/tipo; ACT-A01 puede consultar alertas activas mediante OUT-O13 |
| APIs usadas     | OUT-O13 (`GET /alertas`), OUT-O16 (semáforo de estado documental) |
| Capacidades     | CAP-AL-01 (generación alerta por vencer), CAP-AL-02 (generación alerta ausente), CAP-AL-03 (generación alerta caducado), CAP-AL-04 (visualización y filtrado de alertas), CAP-AL-05 (desactivación de alertas por baja de proveedor) |

---

## Tabla de pasos (happy path — Tipo 1 POR VENCER)

| # | Nodo      | Arista   | Acción                                                                                   | Actor          |
|---|-----------|----------|------------------------------------------------------------------------------------------|----------------|
| 1 | FIL-S04   | AL-D01   | Documento aprobado entra en la ventana de vencimiento T-X días definida en CAT-D03       | Sistema        |
| 2 | CAT-D03   | AL-D02   | Ventana T-X configurada en el catálogo confirma que el documento está por vencer          | Sistema        |
| 3 | AL-P01    | AL-02    | Sistema genera alerta Tipo 1 POR VENCER para el proveedor asociado al documento           | Sistema        |
| 4 | AL-V01    | AL-D03   | Vista de alertas por proveedor se actualiza con la nueva alerta AL-P01                   | Sistema        |
| 5 | ACT-A01   | —        | Técnico PRL visualiza la alerta en el dashboard y puede consultarla mediante OUT-O13      | ACT-A01        |

---

## Flujos alternativos

### Flujos alternativos

| Paso | Nodo      | Flujo              | Siguiente  | Vista              | Descripción |
|------|-----------|--------------------|------------|--------------------|-------------|
| 1    | CLC-D01   | :generate (Tipo 2) | AL-P02     | AL-V01             | CLC-D01 detecta documento requerido no cargado (ausente). La arista CLC-D06 activa la generación de alerta Tipo 2 AUSENTE. AL-P02 se propaga a AL-V01 mediante AL-03. |
| 2    | FIL-S06   | :generate (Tipo 3) | AL-P03     | AL-V01             | Documento aprobado (FIL-S04) alcanza su fecha de vencimiento y transiciona a FIL-S06. La arista AL-01 activa la generación de alerta Tipo 3 CADUCADO. AL-P03 se propaga a AL-V01 mediante AL-04. |
| 3    | AL-V01    | :filter            | AL-V01     | AL-V01             | ACT-A01 aplica filtros en la vista de alertas por los 7 sujetos disponibles (contratoId, trabajadorId, trabajadorAutonomoId, vehiculoId, centroTrabajoId, eventoCoordinacionId) mediante OUT-O13 con parámetros tipo=1|2|3 y filtros extendidos v3.1. |
| 4    | BJ-P03    | :deactivate        | AL-V01     | AL-V01             | Proveedor dado de baja como inactivo (BJ-P03). La arista BJ-D03 desactiva las alertas asociadas en AL-V01. Las alertas del proveedor dejan de aparecer en la vista activa. |

---

## Tests

### Tests

| ID                              | Proceso | Nodo      | Flujo              | Tipo         | Actor     | Precondición                                                                                       | Descripción |
|---------------------------------|---------|-----------|--------------------|--------------|-----------|----------------------------------------------------------------------------------------------------|-------------|
| T-P-06-AL-P01-happy-01          | P-06    | AL-P01    | happy path         | Integración  | Sistema   | Documento en estado FIL-S04; CAT-D03 con ventana T-X configurada; fecha actual dentro de la ventana | Verificar que el sistema genera alerta Tipo 1 (POR VENCER) cuando un documento aprobado entra en la ventana T-X días antes de su vencimiento. |
| T-P-06-AL-V01-happy-02          | P-06    | AL-V01    | happy path         | E2E          | ACT-A01   | Alerta AL-P01 generada previamente                                                                  | Verificar que ACT-A01 visualiza la alerta Tipo 1 en el dashboard de alertas (AL-V01) agrupada correctamente por proveedor. |
| T-P-06-OUT-O13-happy-03         | P-06    | AL-V01    | happy path         | API          | ACT-A01   | Al menos una alerta activa en AL-V01                                                                | Verificar que `GET /alertas` (OUT-O13) devuelve las alertas con los campos correctos y código HTTP 200. |
| T-P-06-AL-P02-generate-01       | P-06    | AL-P02    | :generate (Tipo 2) | Integración  | Sistema   | CLC-D01 con documento requerido sin cargar (flag OB activo en CAT-D04); cálculo de checklist ejecutado | Verificar que CLC-D06 activa la generación de alerta Tipo 2 (AUSENTE) cuando CLC-D01 detecta un documento requerido no cargado. |
| T-P-06-AL-V01-generate-tipo2-02 | P-06    | AL-V01    | :generate (Tipo 2) | E2E          | ACT-A01   | Alerta AL-P02 generada para un proveedor                                                            | Verificar que la alerta Tipo 2 aparece en AL-V01 correctamente etiquetada y agrupada por proveedor/contrato. |
| T-P-06-AL-P03-generate-01       | P-06    | AL-P03    | :generate (Tipo 3) | Integración  | Sistema   | Documento en estado FIL-S04 que supera su fecha de vencimiento y transiciona a FIL-S06              | Verificar que la arista AL-01 activa la generación de alerta Tipo 3 (CADUCADO) cuando un documento transiciona de FIL-S04 a FIL-S06. |
| T-P-06-AL-V01-generate-tipo3-02 | P-06    | AL-V01    | :generate (Tipo 3) | E2E          | ACT-A01   | Alerta AL-P03 generada para un proveedor                                                            | Verificar que la alerta Tipo 3 aparece en AL-V01 correctamente etiquetada y separada de alertas Tipo 1 y Tipo 2. |
| T-P-06-AL-V01-filter-01         | P-06    | AL-V01    | :filter            | API          | ACT-A01   | Alertas de múltiples tipos y sujetos activas en AL-V01                                              | Verificar que `GET /alertas?tipo=1` filtra y devuelve únicamente alertas Tipo 1 (POR VENCER). |
| T-P-06-AL-V01-filter-02         | P-06    | AL-V01    | :filter            | API          | ACT-A01   | Alertas asociadas a un contratoId específico activas en AL-V01                                      | Verificar que `GET /alertas?contratoId={id}` filtra alertas por contrato usando los filtros extendidos v3.1. |
| T-P-06-AL-V01-filter-03         | P-06    | AL-V01    | :filter            | API          | ACT-A01   | Alertas asociadas a trabajadorId, vehiculoId y centroTrabajoId distintos                            | Verificar que los 7 filtros de sujeto (contratoId, trabajadorId, trabajadorAutonomoId, vehiculoId, centroTrabajoId, eventoCoordinacionId) funcionan correctamente en combinación. |
| T-P-06-AL-V01-filter-04         | P-06    | AL-V01    | :filter            | E2E          | ACT-A01   | Dashboard de alertas con datos de múltiples proveedores                                             | Verificar que ACT-A01 puede filtrar alertas desde la interfaz por tipo y por sujeto sin errores de visualización. |
| T-P-06-AL-V01-deactivate-01     | P-06    | AL-V01    | :deactivate        | Integración  | Sistema   | Proveedor con alertas activas (AL-P01, AL-P02 y/o AL-P03) en AL-V01; proveedor dado de baja (BJ-P03) | Verificar que la arista BJ-D03 desactiva todas las alertas del proveedor en AL-V01 al ejecutarse BJ-P03. |
| T-P-06-AL-V01-deactivate-02     | P-06    | AL-V01    | :deactivate        | API          | ACT-A01   | Proveedor previamente dado de baja con alertas desactivadas                                         | Verificar que `GET /alertas` (OUT-O13) no devuelve alertas del proveedor dado de baja tras ejecutarse BJ-D03. |

---

## Notas

### Pendientes (PENDIENTE)

- **Q49-Q58 (FLUJO-30.md)**: El valor concreto de la ventana T-X (días antes del vencimiento que activa AL-P01) y su configurabilidad por tipo de documento/contrato están pendientes de decisión de negocio. Hasta su resolución, el valor T-X se considera configurable mediante CAT-D03 pero sin valor por defecto confirmado.

### Referencias de nodos

| Nodo ID  | Descripción |
|----------|-------------|
| FIL-S04  | Estado documental: aprobado |
| FIL-S06  | Estado documental: vencido |
| CAT-D03  | Catálogo — ventana de vencimiento T-X días |
| CLC-D01  | Resultado de cálculo de checklist — documentos requeridos (presentes/ausentes) |
| AL-P01   | Alerta Tipo 1: documento POR VENCER (en ventana T-X) |
| AL-P02   | Alerta Tipo 2: documento AUSENTE (requerido sin cargar) |
| AL-P03   | Alerta Tipo 3: documento CADUCADO (dentro de ventana de renovación CAE) |
| AL-V01   | Vista de alertas por proveedor (agrupada por contrato/trabajador/vehículo/tipo) |
| ACT-A01  | Técnico PRL |
| BJ-P03   | Proceso de baja de proveedor inactivo |
| OUT-O13  | `GET /alertas` — consulta de alertas con filtros extendidos v3.1 |
| OUT-O16  | Semáforo de estado documental por proveedor |
