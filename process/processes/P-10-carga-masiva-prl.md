# P-10 · Carga masiva de documentos por PRL

## P-10 · Carga masiva de documentos por PRL

| Campo           | Valor |
|-----------------|-------|
| ID              | P-10  |
| Actor principal | Técnico PRL (ACT-A01) / Sistema (CLC-D01 vía CLC-09) |
| Trigger         | ACT-A01 solicita carga masiva de documentos (ACT-03) → IN-I04; o CLC-D01 detecta documentos faltantes y emite solicitud automática (CLC-09) → IN-I04 |
| Precondiciones  | Proveedor existente en el sistema con nivel de riesgo asignado (RK-D01). CLC-D01 calculado con al menos un documento requerido faltante. Técnico PRL autenticado con rol `cae-equipo-prl`. |
| Postcondición   | IN-I04 registra la solicitud de documentos. Por cada documento: FIL-P01 iniciado individualmente (flujo P-03). Informe de progreso accesible. Al menos un documento pasa por P-03 hasta FIL-S04 (aprobado) o FIL-S05 (rechazado). |
| APIs usadas     | IN-I04 (POST /notificaciones/documentos — solicitud/batch), OUT-O04 (cascada CLC-D01), OUT-O16 (semáforo estado docs), OUT-O06 (metadatos FIL-P01), OUT-O01/OUT-O02/OUT-O07 (salidas FIL-D01) |
| Capacidades     | CAP-IN-04 (notificación/solicitud batch de documentos), CAP-FIL-01 (carga individual × N — ver P-03), CAP-CLC-09 (trigger automático desde CLC-D01), CAP-OUT-16 (semáforo estado por proveedor) |

---

## Tabla de pasos (happy path)

| #  | Nodo    | Arista                            | Acción                                                                                                              | Actor               |
|----|---------|-----------------------------------|---------------------------------------------------------------------------------------------------------------------|---------------------|
| 1  | ACT-A01 | ACT-03 · peticiones masivas       | Técnico PRL selecciona múltiples tipos documentales y proveedores/sujetos y lanza solicitud masiva                  | Técnico PRL         |
| 2  | IN-I04  | —                                 | Portal registra la solicitud batch en IN-I04: lista de tipos de documento, proveedor, sujetos (incl. SUJ-D04 v3.1)  | Sistema             |
| 3  | CLC-D01 | CLC-09 · solicita docs faltantes  | (Trigger alternativo) CLC-D01 detecta documentos faltantes y emite IN-I04 automáticamente vía CLC-09               | Sistema             |
| 4  | IN-I04  | —                                 | IN-I04 descompone la solicitud: por cada ítem de la lista genera una entrada de carga individual                    | Sistema             |
| 5  | FIL-P01 | FIL-01                            | Para cada documento: FIL-P01 inicia la carga de archivo + metadatos (repetido × N items); gateway FIL-G01 valida   | Técnico PRL         |
| 6  | FIL-P01 | FIL-05 (→ FIL-G04)               | Cada carga supera las validaciones de FIL-G01 (formato) y FIL-P02 (viabilidad); llega a FIL-G04 (decisión OCR)    | Sistema             |
| 7  | FIL-P01 | FIL-05a (off/sin OCR → FIL-D01)  | OCR desactivado o no aplicable: el documento pasa directamente a FIL-D01 (almacenamiento persistente)               | Sistema             |
| 8  | FIL-P01 | FIL-06                            | FIL-D01 genera los metadatos y salidas OUT-O01/OUT-O02/OUT-O07; queda pendiente de revisión en FIL-G03             | Sistema             |
| 9  | FIL-G03 | FIL-09 · aprueba                  | Técnico PRL o Admin CAE aprueba cada documento individual; FIL-S04 alcanzado por cada doc aprobado                  | Técnico PRL / Admin |
| 10 | OUT-O16 | OUT-D16b · estado aprobado        | FIL-S04 actualiza semáforo OUT-O16 para el proveedor; ACT-A01 y ACT-A03 pueden consultar el estado actualizado      | Sistema             |

---

## Flujos alternativos

| Paso | Nodo    | Flujo            | Siguiente   | Vista                                      | Descripción |
|------|---------|------------------|-------------|---------------------------------------------|-------------|
| 2    | IN-I04  | :error           | IN-I04      | Pantalla de error solicitud batch           | El proveedor indicado no existe en el sistema (404). La solicitud batch no se inicia; se muestra error al Técnico PRL antes de que arranque cualquier carga individual. |
| 2    | IN-I04  | :warning         | IN-I04      | Modal de advertencia solicitud parcial      | Algunos tipos documentales de la lista tienen sujeto no aplicable (flags NA en CAT-D04). El sistema advierte al Técnico PRL de los ítems que se omitirán antes de confirmar el batch. |
| 2    | IN-I04  | :warning         | IN-I04      | Modal de confirmación — cancelar batch      | Técnico PRL cancela la advertencia anterior: el batch completo se descarta sin iniciar ningún FIL-P01. |
| 2    | IN-I04  | :omit            | OUT-O16     | Vista estado semáforo                       | IN-I04 asíncrono (Q48 PENDIENTE): flujo síncrono no confirmado. El sistema puede registrar la solicitud sin esperar respuesta inmediata; el semáforo OUT-O16 refleja estado PENDIENTE hasta resolución. |
| 5    | FIL-P01 | :error           | FIL-S01     | Vista error validación archivo              | Un documento individual falla en FIL-G01 (formato inválido) o FIL-P02 (archivo no viable). FIL-S01 registra el fallo; el resto del batch continúa de forma independiente (fallo parcial). |
| 9    | FIL-G03 | :warning         | FIL-S05     | Vista rechazo documento individual          | Admin CAE rechaza un documento individual (FIL-10 → FIL-S05). El Técnico PRL recibe notificación de rechazo; los demás documentos del batch no se ven afectados. |
| 9    | FIL-G03 | :warning         | FIL-G03     | Modal confirmación mantener rechazo         | Técnico PRL puede apelar o cancelar la acción de rechazo: si cancela, el documento vuelve a estado pendiente en FIL-G03 sin efectos sobre otros docs del batch. |

---

## Tests

| ID                                  | Proceso | Nodo    | Flujo     | Tipo        | Actor               | Precondición                                                                                           | Descripción |
|-------------------------------------|---------|---------|-----------|-------------|---------------------|--------------------------------------------------------------------------------------------------------|-------------|
| T-P-10-IN-I04-happy-01             | P-10    | IN-I04  | happy     | E2E         | Técnico PRL         | Proveedor existente con RK-D01. CLC-D01 calculado con 3 docs faltantes. PRL autenticado con cae-equipo-prl. | Verificar que ACT-A01 puede lanzar solicitud masiva via ACT-03 → IN-I04 con lista de 3 tipos documentales y que IN-I04 registra la solicitud batch correctamente. |
| T-P-10-FIL-P01-happy-01            | P-10    | FIL-P01 | happy     | E2E         | Técnico PRL         | IN-I04 batch registrado con 3 ítems. Archivos válidos preparados.                                     | Verificar que cada FIL-P01 del batch se inicia de forma independiente, supera FIL-G01 + FIL-P02 + FIL-G04 y llega a FIL-D01 sin error. |
| T-P-10-FIL-G03-happy-01            | P-10    | FIL-G03 | happy     | E2E         | Técnico PRL / Admin | 3 documentos en estado FIL-D01 pendientes de revisión en FIL-G03.                                     | Verificar que tras aprobación en FIL-G03 (FIL-09), cada documento alcanza FIL-S04 y OUT-O16 refleja estado aprobado para el proveedor. |
| T-P-10-CLC-D01-happy-01            | P-10    | CLC-D01 | happy     | Integración | Sistema             | CLC-D01 calculado con docs faltantes. CLC-09 habilitado en config.                                    | Verificar que CLC-D01 emite IN-I04 automáticamente vía CLC-09 con la lista de tipos documentales faltantes para el proveedor correspondiente. |
| T-P-10-IN-I04-error-01             | P-10    | IN-I04  | :error    | E2E         | Técnico PRL         | ID de proveedor inexistente en el sistema.                                                             | Verificar que IN-I04 devuelve 404 y la UI muestra error al Técnico PRL antes de iniciar ningún FIL-P01; el batch no se crea. |
| T-P-10-IN-I04-warning-01           | P-10    | IN-I04  | :warning  | E2E         | Técnico PRL         | Batch con 3 ítems donde 1 tiene sujeto marcado NA en CAT-D04.                                         | Verificar que el sistema muestra advertencia al Técnico PRL indicando el ítem NA que se omitirá; tras confirmar, los 2 ítems válidos continúan y el NA se descarta. |
| T-P-10-IN-I04-warning-02           | P-10    | IN-I04  | :warning  | E2E         | Técnico PRL         | Misma situación que T-P-10-IN-I04-warning-01 (modal de advertencia visible).                          | Verificar que si el Técnico PRL cancela la advertencia, el batch completo se descarta sin crear ningún FIL-P01. |
| T-P-10-IN-I04-omit-01              | P-10    | IN-I04  | :omit     | Integración | Sistema             | Comportamiento asíncrono activo (Q48 pendiente de definición).                                        | Verificar que si IN-I04 opera en modo asíncrono, el sistema registra la solicitud y OUT-O16 muestra estado PENDIENTE hasta que cada documento individual sea procesado. PENDIENTE: confirmar modo síncrono o asíncrono (Q48). |
| T-P-10-FIL-P01-error-01            | P-10    | FIL-P01 | :error    | E2E         | Técnico PRL         | Batch de 3 docs. El segundo archivo tiene formato inválido (rechazado por FIL-G01).                   | Verificar que el documento inválido llega a FIL-S01 con error de validación y el batch continúa procesando los otros 2 documentos de forma independiente (fallo parcial no bloquea el batch). |
| T-P-10-FIL-G03-warning-01         | P-10    | FIL-G03 | :warning  | E2E         | Admin CAE           | Documento individual en FIL-G03 pendiente de revisión. Admin autenticado con cae-admin.               | Verificar que Admin CAE puede rechazar un documento individual (FIL-10 → FIL-S05) y que el Técnico PRL recibe notificación de rechazo sin que los demás documentos del batch resulten afectados. |
| T-P-10-FIL-G03-warning-02         | P-10    | FIL-G03 | :warning  | E2E         | Técnico PRL         | Documento en FIL-S05 (rechazado). Modal de apelación/cancelación visible.                             | Verificar que si el Técnico PRL cancela la acción de rechazo (apelación), el documento vuelve a estado pendiente en FIL-G03 y el contador de rechazos del batch no varía. |

---
