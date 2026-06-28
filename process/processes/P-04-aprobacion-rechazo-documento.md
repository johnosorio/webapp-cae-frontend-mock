## P-04 · Aprobación / rechazo de documento

| Campo           | Valor                                                                                                              |
|-----------------|--------------------------------------------------------------------------------------------------------------------|
| ID              | P-04                                                                                                               |
| Actor principal | ACT-A01 (Técnico PRL), ACT-A02 (Admin CAE)                                                                        |
| Trigger         | Documento en estado FIL-S03 (cargado/validado) pendiente de revisión                                              |
| Precondiciones  | El documento existe y está en estado FIL-S03; el revisor (PRL o Admin) tiene sesión activa                        |
| Postcondición   | El documento queda en estado FIL-S04 (aprobado) o FIL-S05 (rechazado); evento registrado en FIL-D03               |
| APIs usadas     | OUT-O14 (`POST /documentos/{id}/revision`, accion=aprobar\|rechazar, motivo obligatorio si rechaza)               |
| Capacidades     | CAP-FIL-04 (aprobar documento), CAP-FIL-05 (rechazar documento), CAP-FIL-AUD-02 (auditoría de revisión FIL-D03)   |

---

### Tabla de pasos (happy path)

| #  | Nodo    | Arista     | Acción                                                                                       | Actor              |
|----|---------|------------|----------------------------------------------------------------------------------------------|--------------------|
| 1  | ACT-A01 | ACT-02     | Técnico PRL accede al flujo de revisión de documento                                         | ACT-A01 (PRL)      |
| 2  | FIL-G03 | —          | Gateway: revisor (PRL o Admin) consulta el documento en estado FIL-S03 y decide acción       | ACT-A01 / ACT-A02  |
| 3  | FIL-G03 | OUT-D13    | Se invoca `OUT-O14` (`POST /documentos/{id}/revision`) con `accion=aprobar`                  | Sistema            |
| 4  | FIL-G03 | FIL-09     | Gateway resuelve aprobación → transición a FIL-S04                                          | Sistema            |
| 5  | FIL-S04 | —          | Documento queda en estado **aprobado**                                                       | Sistema            |
| 6  | FIL-G03 | AUD-D02    | Evento de revisión (aprobación) registrado en FIL-D03                                       | Sistema            |

> **Nota:** El paso 2 también se activa desde ACT-A02 vía arista ACT-04. Ambos actores convergen en FIL-G03.

---

### Flujos alternativos

| Paso | Nodo    | Flujo            | Siguiente | Vista                          | Descripción                                                                                                                                   |
|------|---------|------------------|-----------|--------------------------------|-----------------------------------------------------------------------------------------------------------------------------------------------|
| 2    | FIL-G03 | :error           | FIL-S05   | Modal confirmación rechazo     | El revisor elige rechazar el documento. `OUT-O14` se invoca con `accion=rechazar` y `motivo` informado. El documento transiciona a FIL-S05.    |
| 2    | FIL-G03 | :error           | —         | Error 400 (Q61)                | El revisor intenta rechazar sin proporcionar `motivo`. La API devuelve HTTP 400. El documento permanece en FIL-S03. (Q61: motivo obligatorio)   |
| 2    | FIL-G03 | :ocr_block       | —         | Error 409                      | El revisor intenta llamar `OUT-O14` sobre un documento en estado FIL-S02 (OCR pendiente). La API devuelve HTTP 409 (v3.1 delta). Sin cambio de estado. |
| 2    | FIL-G03 | :omit            | FIL-S03   | —                              | No hay revisor disponible. El documento permanece en estado FIL-S03 (cargado). No se genera evento de revisión en FIL-D03.                    |
| 5    | FIL-S04 | vencimiento      | FIL-S06   | Alerta vencimiento             | Tras aprobación, el documento alcanza su fecha de caducidad. Transición automática a FIL-S06 (vencido — marcado INVÁLIDO) vía arista FIL-D01. |
| 5    | FIL-S04 | baja riesgo      | FIL-S07   | —                              | Cambio de nivel de riesgo provoca baja lógica del documento aprobado. Transición automática a FIL-S07 (eliminado_lógico) vía arista FIL-D02.  |
| 3    | FIL-S05 | —                | FIL-S07   | —                              | Documento rechazado transiciona a FIL-S07 (eliminado_lógico) vía arista FIL-D03; visible en histórico y auditoría.                           |

---

### Tests

| ID                         | Proceso | Nodo    | Flujo       | Tipo        | Actor     | Precondición                                                         | Descripción                                                                                                                        |
|----------------------------|---------|---------|-------------|-------------|-----------|----------------------------------------------------------------------|------------------------------------------------------------------------------------------------------------------------------------|
| T-P-04-FIL-G03-happy-01    | P-04    | FIL-G03 | happy       | Playwright  | ACT-A01   | Documento en FIL-S03; sesión activa como Técnico PRL                | Técnico PRL aprueba un documento. Verificar que el estado final es FIL-S04 y que el evento aparece en FIL-D03.                    |
| T-P-04-FIL-G03-happy-02    | P-04    | FIL-G03 | happy       | Playwright  | ACT-A02   | Documento en FIL-S03; sesión activa como Admin CAE                  | Admin CAE aprueba un documento. Verificar que el estado final es FIL-S04 y que el evento aparece en FIL-D03.                      |
| T-P-04-FIL-G03-error-01    | P-04    | FIL-G03 | :error      | Playwright  | ACT-A01   | Documento en FIL-S03; sesión activa como Técnico PRL                | Técnico PRL rechaza un documento informando motivo. Verificar estado FIL-S05 y registro en FIL-D03.                              |
| T-P-04-FIL-G03-error-02    | P-04    | FIL-G03 | :error      | Playwright  | ACT-A02   | Documento en FIL-S03; sesión activa como Admin CAE                  | Admin CAE intenta rechazar documento sin motivo (Q61). Verificar que la API devuelve HTTP 400 y el estado permanece en FIL-S03.  |
| T-P-04-FIL-G03-ocr-01      | P-04    | FIL-G03 | :ocr_block  | JUnit       | ACT-A01   | Documento en FIL-S02 (OCR pendiente)                                | Intento de llamar `POST /documentos/{id}/revision` sobre doc en FIL-S02. Verificar HTTP 409 y sin cambio de estado (v3.1 delta). |
| T-P-04-FIL-G03-omit-01     | P-04    | FIL-G03 | :omit       | Playwright  | —         | Documento en FIL-S03; sin revisor asignado ni acción iniciada       | Sin acción del revisor, el documento permanece en FIL-S03. Verificar que FIL-D03 no registra evento de revisión.                 |
| T-P-04-FIL-S04-venc-01     | P-04    | FIL-S04 | vencimiento | JUnit       | Sistema   | Documento en FIL-S04 con fecha de caducidad alcanzada               | Verificar que el job de vencimiento transiciona el documento a FIL-S06 y lo marca INVÁLIDO (arista FIL-D01).                     |
| T-P-04-FIL-S04-riesgo-01   | P-04    | FIL-S04 | baja riesgo | JUnit       | Sistema   | Documento en FIL-S04; cambio de nivel de riesgo que lo descataloga  | Verificar que la baja de riesgo transiciona el documento a FIL-S07 (eliminado_lógico, arista FIL-D02).                           |
| T-P-04-FIL-S05-elim-01     | P-04    | FIL-S05 | —           | JUnit       | Sistema   | Documento en FIL-S05 (rechazado)                                    | Verificar que el documento rechazado transiciona automáticamente a FIL-S07 vía FIL-D03 y es visible en histórico/auditoría.      |
| T-P-04-FIL-D03-aud-01      | P-04    | FIL-D03 | happy       | JUnit       | Sistema   | Documento aprobado o rechazado por cualquier actor                  | Verificar que FIL-D03 registra el evento de auditoría con actor, acción, timestamp y resultado correcto (arista AUD-D02).         |
