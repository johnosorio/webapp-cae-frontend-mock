## P-09 · Consulta de histórico de versiones de un documento

| Campo           | Valor                                                                                                                                                      |
|-----------------|------------------------------------------------------------------------------------------------------------------------------------------------------------|
| ID              | P-09                                                                                                                                                       |
| Actor principal | ACT-A01 (Técnico PRL), ACT-A02 (Admin CAE)                                                                                                                |
| Trigger         | El actor solicita ver el historial completo de versiones de un documento concreto                                                                           |
| Precondiciones  | El documento existe en FIL-D01; el actor tiene sesión activa con rol `cae-equipo-prl` o `cae-admin`                                                        |
| Postcondición   | El sistema devuelve la lista ordenada de versiones del documento, incluyendo las entradas con estado FIL-S07 (eliminado_lógico) visibles en auditoría        |
| APIs usadas     | OUT-O07 (`GET /documentos/{id}/versiones`), OUT-O02 (`GET /documentos/{id}` — metadatos, incluye `requiereOcr` desde v3.1)                                  |
| Capacidades     | CAP-FIL-07 (consulta de histórico de versiones), CAP-FIL-AUD-03 (visibilidad de eliminados lógicos en auditoría), CAP-FIL-META-02 (metadatos de documento) |

---

### Tabla de pasos (happy path)

| #  | Nodo     | Arista   | Acción                                                                                                                         | Actor              |
|----|----------|----------|--------------------------------------------------------------------------------------------------------------------------------|--------------------|
| 1  | ACT-A01  | —        | Técnico PRL (o Admin CAE) navega al detalle de un documento e inicia la consulta del histórico de versiones                    | ACT-A01 / ACT-A02  |
| 2  | OUT-O07  | OUT-D03  | Se invoca `GET /documentos/{id}/versiones`. El sistema consulta FIL-D01 y recupera todas las versiones registradas del documento | Sistema            |
| 3  | FIL-D01  | FIL-07   | FIL-D01 proporciona el historial completo (versión 1 → versión N) incluyendo entradas en FIL-S07 (eliminado_lógico)            | Sistema            |
| 4  | FIL-G02  | —        | La máquina de estados FIL-G02 provee las transiciones de estado asociadas a cada versión (cargado → aprobado → vencido, etc.) | Sistema            |
| 5  | OUT-O02  | OUT-D02  | Opcionalmente, se invoca `GET /documentos/{id}` para obtener los metadatos del documento (incluye `requiereOcr` desde v3.1)    | Sistema            |
| 6  | FIL-D03  | AUD-D03  | Las entradas FIL-S07 (eliminado_lógico) están enlazadas a FIL-D03 y son visibles en la vista de histórico/auditoría           | Sistema            |
| 7  | OUT-O07  | —        | El sistema devuelve la lista ordenada: cada ítem incluye `version`, `estado`, `fechaSubida`, `actor` y metadatos relevantes    | Sistema            |

---

### Flujos alternativos

| Paso | Nodo    | Flujo            | Siguiente | Vista                          | Descripción                                                                                                                                                           |
|------|---------|------------------|-----------|--------------------------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| 2    | OUT-O07 | :error           | —         | Error 404                      | El `{id}` proporcionado no corresponde a ningún documento en FIL-D01. La API devuelve HTTP 404. No se muestra histórico.                                               |
| 3    | OUT-O07 | :single_version  | —         | Lista con un único ítem        | El documento solo tiene una versión registrada en FIL-D01. La API devuelve lista con un único ítem. No es un error; se muestra correctamente con indicador de versión única. |
| 3    | OUT-O07 | :with_deleted    | FIL-D03   | Histórico con entradas marcadas | Existen versiones en estado FIL-S07 (eliminado_lógico). Estas entradas son visibles en el histórico con su estado marcado; están enlazadas a FIL-D03 vía AUD-D03.      |
| 5    | OUT-O02 | :with_ocr        | —         | Metadatos con flag OCR         | Los metadatos del documento incluyen `requiereOcr=true` (desde v3.1, fuente CAT-D05). Se muestra el flag en la vista de detalle/metadatos junto al histórico.           |

---

### Tests

| ID                              | Proceso | Nodo    | Flujo           | Tipo       | Actor     | Precondición                                                                                        | Descripción                                                                                                                                                   |
|---------------------------------|---------|---------|-----------------|------------|-----------|-----------------------------------------------------------------------------------------------------|---------------------------------------------------------------------------------------------------------------------------------------------------------------|
| T-P-09-OUT-O07-happy-01         | P-09    | OUT-O07 | happy           | Playwright | ACT-A01   | Documento con 3 versiones en FIL-D01; sesión activa como Técnico PRL                               | Técnico PRL consulta el histórico. Verificar que la respuesta contiene las 3 versiones ordenadas con `estado`, `fechaSubida` y `actor` correctos.             |
| T-P-09-OUT-O07-happy-02         | P-09    | OUT-O07 | happy           | Playwright | ACT-A02   | Documento con 2 versiones en FIL-D01; sesión activa como Admin CAE                                 | Admin CAE consulta el histórico. Verificar que la respuesta contiene las 2 versiones y que la vista se renderiza correctamente.                               |
| T-P-09-OUT-O07-error-01         | P-09    | OUT-O07 | :error          | JUnit      | ACT-A01   | ID de documento inexistente en FIL-D01                                                              | Llamada a `GET /documentos/{id}/versiones` con ID inválido. Verificar que la API devuelve HTTP 404 y no se muestra histórico.                                 |
| T-P-09-OUT-O07-single-version-01 | P-09   | OUT-O07 | :single_version | Playwright | ACT-A01   | Documento con exactamente una versión en FIL-D01; sesión activa                                     | Consulta del histórico de un documento con una única versión. Verificar que la respuesta es una lista de un ítem y se muestra indicador de versión única.     |
| T-P-09-OUT-O07-with-deleted-01  | P-09    | OUT-O07 | :with_deleted   | Playwright | ACT-A02   | Documento con al menos una versión en estado FIL-S07 (eliminado_lógico) en FIL-D01                  | Admin CAE consulta el histórico. Verificar que las versiones eliminadas lógicamente (FIL-S07) aparecen en la lista con su estado marcado y enlace a FIL-D03.  |
| T-P-09-OUT-O07-with-deleted-02  | P-09    | OUT-O07 | :with_deleted   | JUnit      | Sistema   | Documento con versión en FIL-S07 registrada vía AUD-D03 en FIL-D03                                 | Verificar que la entrada FIL-S07 está enlazada a FIL-D03 mediante AUD-D03 y es recuperable en la consulta de versiones.                                      |
| T-P-09-OUT-O02-with-ocr-01      | P-09    | OUT-O02 | :with_ocr       | JUnit      | Sistema   | Documento cuyos metadatos incluyen `requiereOcr=true` (configuración en CAT-D05, v3.1)              | Llamada a `GET /documentos/{id}`. Verificar que la respuesta incluye el campo `requiereOcr=true` en los metadatos (delta v3.1).                               |
| T-P-09-FIL-D03-aud-01           | P-09    | FIL-D03 | happy           | JUnit      | Sistema   | Versión de documento eliminada lógicamente (FIL-S07) presente en FIL-D01                           | Verificar que FIL-D03 registra el evento de baja lógica vía AUD-D03 con actor, timestamp y motivo, y que dicho evento es recuperable desde OUT-O07.           |
