## P-03 · Carga de documento por PRL

| Campo           | Valor                                                                                              |
|-----------------|----------------------------------------------------------------------------------------------------|
| ID              | P-03                                                                                               |
| Actor principal | ACT-A01 (Técnico PRL)                                                                              |
| Trigger         | El técnico PRL sube un archivo con metadatos asociados mediante la UI del portal o la API REST     |
| Precondiciones  | Usuario autenticado con rol `cae-equipo-prl`; proveedor existente en el sistema; tipo de documento configurado en catálogo |
| Postcondición   | Documento almacenado como nueva versión en FIL-D01 + BLOB en FIL-D02; estado `cargado` (OCR off) o `pendiente` (OCR on + tipo requiere OCR); evento de auditoría registrado en FIL-D03; documento encolado para revisión en FIL-G03 |
| APIs usadas     | OUT-O06 (metadatos recibidos), OUT-O01 (listado de versiones), OUT-O05 (descarga BLOB), OUT-D05 (carga archivo), AUD-D01 (auditoría carga) |
| Capacidades     | CAP-FIL-01 (carga de documento), CAP-FIL-02 (validación de metadatos), CAP-FIL-03 (validaciones automáticas), CAP-FIL-04 (OCR gateway), CAP-FIL-05 (versionado de documentos), CAP-FIL-06 (máquina de estados), CAP-FIL-07 (cola de revisión) |

---

### Happy path — OCR desactivado (CAE_OCR_ENABLED=false)

| # | Nodo    | Arista         | Acción                                                                                                      | Actor        |
|---|---------|----------------|-------------------------------------------------------------------------------------------------------------|--------------|
| 1 | ACT-A01 | ACT-01         | Técnico PRL inicia carga: selecciona archivo y rellena metadatos (proveedor, tipo de doc, sujeto documental, fechas) | ACT-A01      |
| 2 | FIL-P01 | FIL-01         | Sistema recibe el archivo + metadatos vía API o UI PRL; registra evento de auditoría en FIL-D03 (AUD-D01)  | Sistema      |
| 3 | FIL-G01 | Sí · FIL-03    | Validación de metadatos mínimos: proveedor presente, ID de documento válido, sujeto documental único y reconocido → pasa validación | Sistema      |
| 4 | FIL-P02 | Sí · FIL-05    | Validaciones automáticas sin OCR: formato de archivo, tamaño, MIME, coherencia de metadatos, fechas de vigencia, ausencia de duplicado → todas correctas | Sistema      |
| 5 | FIL-G04 | No · FIL-05a   | OCR gateway: `CAE_OCR_ENABLED=false` o tipo de documento no requiere OCR → flujo directo sin OCR            | Sistema      |
| 6 | FIL-D01 | FIL-06 / FIL-07| Nueva versión del documento persistida (conservando versiones anteriores); referencia al BLOB enviada a FIL-D02; señal a máquina de estados FIL-G02 | Sistema      |
| 7 | FIL-D02 | —              | Archivo almacenado en BLOB storage                                                                          | Sistema      |
| 8 | FIL-G02 | → FIL-S03      | Máquina de estados determina estado inicial: `cargado`                                                       | Sistema      |
| 9 | FIL-S03 | FIL-08         | Documento en estado `cargado`; encolado para revisión humana                                                 | Sistema      |
| 10| FIL-G03 | —              | Documento disponible en cola de revisión de Técnico PRL / Admin CAE                                         | ACT-A01 / ACT-A02 |

---

### Flujos alternativos

| Paso | Nodo    | Flujo              | Siguiente | Vista                         | Descripción |
|------|---------|--------------------|-----------|-------------------------------|-------------|
| 3    | FIL-G01 | :error · FIL-02    | FIL-S01   | Notificación de error 400     | Metadatos mínimos inválidos: falta proveedor, ID de documento ausente o sujeto documental no reconocido → carga rechazada; respuesta HTTP 400 con `ProblemDetail` indicando campos faltantes |
| 4    | FIL-P02 | :error · FIL-04    | FIL-S01   | Notificación de error 422     | Validaciones automáticas fallidas: formato no permitido, archivo supera tamaño máximo, MIME incorrecto, fechas incoherentes o duplicado detectado → carga rechazada; respuesta HTTP 422 con detalle del fallo |
| 5    | FIL-G04 | :ocr · FIL-05b     | FIL-S02   | Confirmación HTTP 202          | `CAE_OCR_ENABLED=true` Y tipo de documento requiere endorsement OCR → documento pasa a estado `pendiente`; respuesta HTTP 202; OCR se ejecuta en background |
| 5→8  | FIL-S02 | :ocr · FIL-05c     | FIL-S03   | —                             | OCR completado y validado → documento transiciona a estado `cargado`; continúa flujo normal hacia FIL-G03 |
| 9    | FIL-S03 | :omit · (sin cola) | FIL-D03   | —                             | Tipo de documento marcado como `autoAprobado` en catálogo → pasa directamente a FIL-S04 (aprobado) sin pasar por FIL-G03; auditoría registrada |

---

### Tests

| ID                              | Proceso | Nodo    | Flujo           | Tipo        | Actor   | Precondición                                                         | Descripción |
|---------------------------------|---------|---------|-----------------|-------------|---------|----------------------------------------------------------------------|-------------|
| T-P-03-FIL-P01-happy-01         | P-03    | FIL-P01 | :happy          | integración | ACT-A01 | Usuario autenticado rol `cae-equipo-prl`, proveedor activo en BBDD   | Carga exitosa de documento PDF con todos los metadatos; verifica HTTP 201 y registro en FIL-D01 |
| T-P-03-FIL-G01-error-01         | P-03    | FIL-G01 | :error          | integración | ACT-A01 | Petición sin campo `proveedorId`                                      | Metadatos incompletos: falta `proveedorId` → HTTP 400, `ProblemDetail` con tipo `https://cae.ontime.es/errors/metadatos-invalidos` |
| T-P-03-FIL-G01-error-02         | P-03    | FIL-G01 | :error          | integración | ACT-A01 | Petición con sujeto documental desconocido (`"sujetoDesconocido"`)   | Sujeto documental no reconocido → HTTP 400 indicando campo `sujetoDocumental` inválido |
| T-P-03-FIL-P02-error-01         | P-03    | FIL-P02 | :error          | integración | ACT-A01 | Archivo `.exe` (MIME `application/octet-stream`)                     | Formato de archivo no permitido → HTTP 422, código de error `FORMATO_NO_PERMITIDO` |
| T-P-03-FIL-P02-error-02         | P-03    | FIL-P02 | :error          | integración | ACT-A01 | Archivo PDF de 55 MB (supera límite configurado)                     | Archivo supera tamaño máximo permitido → HTTP 422, código `TAMANIO_EXCEDIDO` |
| T-P-03-FIL-P02-error-03         | P-03    | FIL-P02 | :error          | integración | ACT-A01 | Documento idéntico (mismo hash) ya existente para el mismo proveedor | Duplicado detectado → HTTP 422, código `DOCUMENTO_DUPLICADO` |
| T-P-03-FIL-G04-off-01           | P-03    | FIL-G04 | :ocr            | integración | Sistema | `CAE_OCR_ENABLED=false`, tipo de documento con `requiereOcr=true`    | OCR desactivado a nivel sistema: aunque el tipo requiere OCR, el documento pasa a estado `cargado` directamente → HTTP 201 |
| T-P-03-FIL-G04-off-02           | P-03    | FIL-G04 | :ocr            | integración | Sistema | `CAE_OCR_ENABLED=false`, tipo de documento con `requiereOcr=false`   | OCR desactivado, tipo no requiere OCR → flujo directo, estado `cargado`, HTTP 201 |
| T-P-03-FIL-G04-on-no-ocr-01    | P-03    | FIL-G04 | :ocr            | integración | Sistema | `CAE_OCR_ENABLED=true`, tipo de documento con `requiereOcr=false`    | OCR activado pero tipo no requiere endorsement → flujo directo sin OCR, estado `cargado`, HTTP 201 |
| T-P-03-FIL-G04-on-ocr-01       | P-03    | FIL-G04 | :ocr            | integración | Sistema | `CAE_OCR_ENABLED=true`, tipo de documento con `requiereOcr=true`     | OCR activado y tipo requiere endorsement → estado `pendiente`, HTTP 202; tras completar OCR, transición automática a `cargado` |
| T-P-03-FIL-D01-happy-01         | P-03    | FIL-D01 | :happy          | unitario    | Sistema | Documento válido ya existente con 2 versiones previas               | Nueva carga genera versión 3; versiones 1 y 2 se conservan intactas en FIL-D01 |
| T-P-03-FIL-D02-happy-01         | P-03    | FIL-D02 | :happy          | integración | Sistema | Carga válida con FIL-D01 exitoso                                     | Archivo binario almacenado correctamente en BLOB; URL de descarga disponible en OUT-O05 |
| T-P-03-FIL-G02-happy-01         | P-03    | FIL-G02 | :happy          | unitario    | Sistema | Documento recién cargado sin OCR                                     | Máquina de estados asigna estado inicial `cargado`; transición registrada en auditoría |
| T-P-03-FIL-S03-happy-01         | P-03    | FIL-S03 | :happy          | integración | ACT-A01 | Documento en estado `cargado`                                        | Documento aparece en cola de revisión de FIL-G03; técnico PRL puede verlo en la UI |
| T-P-03-FIL-D03-audit-01         | P-03    | FIL-D03 | :happy          | integración | Sistema | Cualquier carga completada (exitosa o rechazada)                     | Evento de auditoría AUD-D01 registrado en FIL-D03 con timestamp, actor, resultado y metadatos de la carga |
| T-P-03-SUJ-D01-ok-01            | P-03    | FIL-G01 | :happy          | integración | ACT-A01 | Tipo de sujeto: `proveedor`                                          | Carga con `sujetoDocumental=proveedor` supera FIL-G01 y llega a FIL-S03 con estado `cargado` |
| T-P-03-SUJ-D02-ok-01            | P-03    | FIL-G01 | :happy          | integración | ACT-A01 | Tipo de sujeto: `contrato`                                           | Carga con `sujetoDocumental=contrato` supera FIL-G01 y llega a FIL-S03 con estado `cargado` |
| T-P-03-SUJ-D03-ok-01            | P-03    | FIL-G01 | :happy          | integración | ACT-A01 | Tipo de sujeto: `trabajador`                                         | Carga con `sujetoDocumental=trabajador` supera FIL-G01 y llega a FIL-S03 con estado `cargado` |
| T-P-03-SUJ-D04-ok-01            | P-03    | FIL-G01 | :happy          | integración | ACT-A01 | Tipo de sujeto: `trabajadorAutonomo` (nuevo v3.1)                    | Carga con `sujetoDocumental=trabajadorAutonomo` supera FIL-G01 y llega a FIL-S03 con estado `cargado` |
| T-P-03-SUJ-D04-error-01         | P-03    | FIL-G01 | :error          | integración | ACT-A01 | Sujeto `trabajadorAutonomo` sin `trabajadorAutonomoId` en metadatos  | Sujeto nuevo sin referencia de entidad → HTTP 400, campo `trabajadorAutonomoId` requerido |
| T-P-03-SUJ-D05-ok-01            | P-03    | FIL-G01 | :happy          | integración | ACT-A01 | Tipo de sujeto: `vehiculo`                                           | Carga con `sujetoDocumental=vehiculo` supera FIL-G01 y llega a FIL-S03 con estado `cargado` |
| T-P-03-SUJ-D06-ok-01            | P-03    | FIL-G01 | :happy          | integración | ACT-A01 | Tipo de sujeto: `centroTrabajo` (nuevo v3.1)                         | Carga con `sujetoDocumental=centroTrabajo` supera FIL-G01 y llega a FIL-S03 con estado `cargado` |
| T-P-03-SUJ-D06-error-01         | P-03    | FIL-G01 | :error          | integración | ACT-A01 | Sujeto `centroTrabajo` sin `centroTrabajoId` en metadatos            | Sujeto nuevo sin referencia de entidad → HTTP 400, campo `centroTrabajoId` requerido |
| T-P-03-SUJ-D07-ok-01            | P-03    | FIL-G01 | :happy          | integración | ACT-A01 | Tipo de sujeto: `eventoCoordinacion` (nuevo v3.1)                    | Carga con `sujetoDocumental=eventoCoordinacion` supera FIL-G01 y llega a FIL-S03 con estado `cargado` |
| T-P-03-SUJ-D07-error-01         | P-03    | FIL-G01 | :error          | integración | ACT-A01 | Sujeto `eventoCoordinacion` sin `eventoCoordinacionId` en metadatos  | Sujeto nuevo sin referencia de entidad → HTTP 400, campo `eventoCoordinacionId` requerido |

---

### Notas de implementación

¹ **OCR gateway (FIL-G04)** es la única novedad de v3.1 en este proceso. La variable `CAE_OCR_ENABLED` controla el interruptor global; a nivel de catálogo, cada tipo de documento tiene el atributo booleano `requiereOcr`. Ambas condiciones deben ser `true` para que el documento entre en flujo OCR (estado `pendiente`, HTTP 202).

² **Sujetos documentales v3.1**: se incorporan tres nuevos sujetos — `trabajadorAutonomo`, `centroTrabajo` y `eventoCoordinacion`. El campo `sujetoDocumental` es obligatorio; la entidad referenciada (p. ej. `trabajadorAutonomoId`) también lo es cuando el sujeto corresponde a una entidad gestionada. Los cuatro sujetos previos (`proveedor`, `contrato`, `trabajador`, `vehiculo`) mantienen comportamiento sin cambios.

³ **Auditoría completa**: el nodo FIL-D03 registra todos los eventos del proceso, incluidos rechazos en FIL-G01 y FIL-P02. El campo `resultado` del evento diferencia `CARGA_ACEPTADA`, `METADATOS_INVALIDOS`, `VALIDACION_FALLIDA` y `OCR_PENDIENTE`.

⁴ **Versionado**: FIL-D01 nunca sobrescribe. Cada nueva carga del mismo documento para el mismo proveedor/sujeto genera una versión nueva; las versiones previas permanecen accesibles vía OUT-O01.

⁵ **Propagación de identidad**: BFF propaga la identidad como `Authorization: Bearer <Azure AD JWT>`. Cada microservicio downstream valida el JWT con `oauth2ResourceServer().jwt(...)`. No se usan headers `X-CAE-User-Id` ni `X-CAE-Roles`.
