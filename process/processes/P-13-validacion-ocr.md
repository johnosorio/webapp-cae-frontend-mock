# P-13 · Validación OCR de documento

## Cabecera del proceso

| Campo           | Valor |
|-----------------|-------|
| ID              | P-13  |
| Actor principal | Sistema (servicio OCR interno) |
| Trigger         | Documento entra en estado FIL-S02 (pendiente — OCR en proceso) tras pasar FIL-G04 con `CAE_OCR_ENABLED=true` y tipo documental con `requiereOcr=true` |
| Precondiciones  | 1) `CAE_OCR_ENABLED=true` en configuración del servicio. 2) El tipo documental tiene el flag `requiereOcr=true` (CAT-D05). 3) El documento ha sido subido correctamente y el proceso P-03 derivó el flujo a FIL-S02 vía FIL-G04. 4) El documento aún no ha sido revisado por PRL/Admin (estado pendiente, no cargado). |
| Postcondición   | El documento queda en estado FIL-S03 (cargado, listo para revisión humana) si el OCR valida correctamente, o en FIL-S05 (rechazado) si el OCR falla. El evento queda registrado en FIL-D03 (auditoría). |
| APIs usadas     | OUT-O14 (revisión/aprobación — devuelve HTTP 409 mientras estado es FIL-S02) |
| Capacidades     | CAP-FIL-02 (gestión de estados documentales), CAP-FIL-05 (validación OCR asíncrona), CAP-AUD-01 (auditoría de eventos) |

---

## Tabla de pasos (happy path)

| # | Nodo     | Arista    | Acción                                                                                          | Actor                     |
|---|----------|-----------|-------------------------------------------------------------------------------------------------|---------------------------|
| 1 | FIL-G04  | FIL-05b   | El gateway evalúa `CAE_OCR_ENABLED=true` AND tipo documental con `requiereOcr=true` (CAT-D05). Resultado: Sí → el documento entra en cola OCR y el sistema responde HTTP 202 al subidor. | Sistema (BFF / Core API) |
| 2 | FIL-S02  | —         | El documento queda en estado **pendiente (OCR en proceso)**. No está disponible para revisión humana. Intentos de aprobación vía OUT-O14 devuelven HTTP 409. | Sistema                   |
| 3 | FIL-S02  | FIL-05c   | El servicio OCR interno analiza el contenido del documento. Validación correcta: la arista FIL-05c dispara la transición de estado FIL-S02 → FIL-S03. | Sistema (servicio OCR)    |
| 4 | FIL-S03  | —         | El documento queda en estado **cargado** (OCR validado). Ya está disponible para la revisión humana por Técnico PRL o Admin CAE (FIL-G03). | Sistema                   |
| 5 | FIL-D03  | AUD-D02   | Se registra el evento de validación OCR satisfactoria en la auditoría de eventos (FIL-D03). | Sistema                   |
| 6 | FIL-G03  | —         | El documento queda en cola de revisión. Un Técnico PRL o Admin CAE puede ahora aprobar (FIL-09 → FIL-S04) o rechazar (FIL-10 → FIL-S05). Inicio del proceso P-04. | Técnico PRL / Admin CAE   |

---

## Flujos alternativos

| Paso | Nodo    | Flujo          | Siguiente | Vista                        | Descripción |
|------|---------|----------------|-----------|------------------------------|-------------|
| 2    | FIL-S02 | :ocr_fail      | FIL-S05   | —                            | El servicio OCR rechaza el documento (contenido ilegible, formato no reconocido o validación fallida). La transición de estado FIL-S02 → FIL-S05 (rechazado) se ejecuta vía FIL-G02. Se registra el evento en FIL-D03. El documento queda rechazado sin intervención humana. |
| 2    | FIL-S02 | :ocr_block     | FIL-S02   | Error HTTP 409               | Mientras el documento está en FIL-S02, un actor (Técnico PRL o Admin CAE) intenta aprobar/revisar llamando a OUT-O14. El sistema devuelve HTTP 409 (Conflict): documento pendiente de validación OCR. El estado no cambia. |
| 1    | FIL-G04 | :ocr_off       | FIL-D01   | —                            | `CAE_OCR_ENABLED=false` en la configuración del servicio. El gateway FIL-G04 evalúa la rama No (arista FIL-05a): el flujo OCR se omite completamente y el documento pasa directamente a FIL-D01 sin pasar por FIL-S02. |
| 1    | FIL-G04 | :no_ocr_type   | FIL-D01   | —                            | `CAE_OCR_ENABLED=true` pero el tipo documental tiene `requiereOcr=false` (CAT-D05 sin flag). El gateway FIL-G04 evalúa la rama No (arista FIL-05a): el flujo OCR se omite y el documento pasa directamente a FIL-D01. |

---

## Tests

| ID                             | Proceso | Nodo    | Flujo        | Tipo      | Actor                  | Precondición                                                                                  | Descripción |
|--------------------------------|---------|---------|--------------|-----------|------------------------|-----------------------------------------------------------------------------------------------|-------------|
| T-P-13-FIL-S02-happy-01        | P-13    | FIL-S02 | happy        | Integración | Sistema (servicio OCR) | `CAE_OCR_ENABLED=true`, tipo documental con `requiereOcr=true`, documento en FIL-S02.        | Verificar que la transición FIL-05c (FIL-S02 → FIL-S03) se ejecuta cuando el servicio OCR valida el documento correctamente. El documento debe quedar en estado FIL-S03 tras el proceso. |
| T-P-13-FIL-S03-happy-01        | P-13    | FIL-S03 | happy        | Integración | Sistema                | Documento en FIL-S03 tras validación OCR satisfactoria.                                       | Verificar que el documento en FIL-S03 está disponible para la cola de revisión de FIL-G03 (Técnico PRL / Admin CAE). El endpoint OUT-O14 debe aceptar la solicitud sin devolver HTTP 409. |
| T-P-13-FIL-D03-happy-01        | P-13    | FIL-D03 | happy        | Integración | Sistema                | Documento transicionado a FIL-S03 correctamente.                                              | Verificar que el evento de validación OCR satisfactoria queda registrado en FIL-D03 (auditoría) con los metadatos correctos (id documento, tipo evento, timestamp, resultado OCR). |
| T-P-13-FIL-S02-ocr_fail-01     | P-13    | FIL-S02 | :ocr_fail    | Integración | Sistema (servicio OCR) | `CAE_OCR_ENABLED=true`, tipo documental con `requiereOcr=true`, documento en FIL-S02. Servicio OCR configurado para devolver fallo. | Verificar que cuando el servicio OCR rechaza el documento, la transición FIL-S02 → FIL-S05 se ejecuta vía FIL-G02. El documento debe quedar en estado FIL-S05 (rechazado) sin intervención humana. |
| T-P-13-FIL-S02-ocr_fail-02     | P-13    | FIL-S02 | :ocr_fail    | Integración | Sistema                | Documento en FIL-S05 tras fallo OCR.                                                          | Verificar que el evento de fallo OCR queda registrado en FIL-D03 con resultado negativo y que el documento en FIL-S05 no es accesible para aprobación (OUT-O14 debe rechazarlo). |
| T-P-13-FIL-S02-ocr_block-01    | P-13    | FIL-S02 | :ocr_block   | API       | Técnico PRL            | Documento en estado FIL-S02 (OCR en proceso, aún no completado).                             | Verificar que una llamada a OUT-O14 (revisión/aprobación) mientras el documento está en FIL-S02 devuelve HTTP 409 Conflict. El estado del documento no debe cambiar tras la llamada. |
| T-P-13-FIL-S02-ocr_block-02    | P-13    | FIL-S02 | :ocr_block   | API       | Admin CAE              | Documento en estado FIL-S02 (OCR en proceso, aún no completado).                             | Verificar que un Admin CAE tampoco puede aprobar/rechazar un documento en FIL-S02. La respuesta HTTP 409 debe incluir un mensaje de error descriptivo indicando que el documento está pendiente de validación OCR. |
| T-P-13-FIL-G04-ocr_off-01      | P-13    | FIL-G04 | :ocr_off     | Integración | Sistema (BFF / Core API) | `CAE_OCR_ENABLED=false` en la configuración del servicio. Tipo documental con `requiereOcr=true`. | Verificar que cuando `CAE_OCR_ENABLED=false`, FIL-G04 toma la rama FIL-05a y el documento pasa directamente a FIL-D01 sin transitar por FIL-S02. No se debe crear ningún registro de evento OCR en FIL-D03. |
| T-P-13-FIL-G04-no_ocr_type-01  | P-13    | FIL-G04 | :no_ocr_type | Integración | Sistema (BFF / Core API) | `CAE_OCR_ENABLED=true`. Tipo documental con `requiereOcr=false` (CAT-D05 sin flag OCR).      | Verificar que cuando el tipo documental no requiere OCR (`requiereOcr=false`), FIL-G04 toma la rama FIL-05a y el documento pasa directamente a FIL-D01 sin transitar por FIL-S02. No se debe crear ningún registro de evento OCR. |
