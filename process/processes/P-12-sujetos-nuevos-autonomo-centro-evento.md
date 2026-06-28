# P-12 · Gestión de documentos por sujetos nuevos (v3.1)

## P-12 · Gestión de documentos por sujetos nuevos (v3.1)

| Campo           | Valor |
|-----------------|-------|
| ID              | P-12  |
| Actor principal | Técnico PRL (ACT-A01), Sistema CAE (ACT-A03) |
| Trigger         | Alta de sujeto documental nuevo: TRABAJADOR_AUTÓNOMO (SUJ-D04), CENTRO_DE_TRABAJO (SUJ-D06) o EVENTO_COORDINACIÓN (SUJ-D07) para un proveedor activo |
| Precondiciones  | Proveedor homologado. Sujeto documental registrado con sujetoId válido. CAT-D04 con flags OB/OP/NA disponible para el sujeto. Escenario CAE determinado (CLC-P04). |
| Postcondición   | Documentos requeridos calculados para el sujeto nuevo (CLC-D01). Técnico PRL notificado para aportación. Semáforo actualizado en OUT-O16. |
| APIs usadas     | OUT-O06 (POST /documentos, sujetoDocumental extendido), OUT-O01 (GET /documentos, filtros ampliados), OUT-O13 (alertas por sujeto), OUT-O16 (estado semáforo por sujeto) |
| Capacidades     | CAP-SUJ-04 (trabajador autónomo), CAP-SUJ-06 (centro de trabajo), CAP-SUJ-07 (evento de coordinación), CAP-CLC-01 (cálculo docs requeridos), CAP-FIL-01 (subida y validación), CAP-AL-01 (alertas) |

---

## Contexto — Sujetos documentales v3.1

La versión 3.1 del modelo CAE introduce tres sujetos documentales nuevos que se incorporan a los cuatro existentes, completando las **7 columnas** de la CAE-MATRIZ (48 tipos de documento × 7 sujetos):

| ID     | Sujeto documental             | Estado  |
|--------|-------------------------------|---------|
| SUJ-D01 | PROVEEDOR                    | Existente |
| SUJ-D02 | CONTRATO_SERVICIO_OBRA       | Existente |
| SUJ-D03 | TRABAJADOR                   | Existente |
| SUJ-D04 | TRABAJADOR_AUTÓNOMO          | **Nuevo v3.1** |
| SUJ-D05 | VEHÍCULO_EQUIPO_MAQUINARIA   | Existente |
| SUJ-D06 | CENTRO_DE_TRABAJO            | **Nuevo v3.1** |
| SUJ-D07 | EVENTO_COORDINACIÓN          | **Nuevo v3.1** |

El subgrafo SUJ informa a CLC-P04 (escenario CAE aplicable), que determina qué flags OB/OP/NA de CAT-D04 aplican a cada columna/sujeto, desembocando en CLC-D01 (documentos requeridos por sujeto).

---

## Tabla de pasos — Happy path (SUJ-D04: TRABAJADOR_AUTÓNOMO)

| # | Nodo     | Arista           | Acción                                                                                                          | Actor       |
|---|----------|------------------|-----------------------------------------------------------------------------------------------------------------|-------------|
| 1 | SUJ      | SUJ-D01          | El sistema identifica el tipo de sujeto documental como TRABAJADOR_AUTÓNOMO (SUJ-D04) para el proveedor activo. | Sistema CAE |
| 2 | CLC-P04  | SUJ-D01 → CLC-P04 | SUJ-D04 informa CLC-P04: se determina el escenario CAE aplicable (p. ej., coordinación sin vínculo laboral).   | Sistema CAE |
| 3 | CAT-D04  | CAT-D06 → CLC-D01 | CAT-D04 (paquete normativo RD 1627/1997) proporciona los flags OB/OP/NA para la columna trabajadorAutónomo.     | Sistema CAE |
| 4 | CLC-P03  | CLC-D01          | CLC-P03 recibe el nivel de riesgo y el sujeto; junto con CLC-P04 y los flags de CAT-D04, se calcula CLC-D01.   | Sistema CAE |
| 5 | CLC-D01  | CLC-09           | CLC-D01 genera la lista de documentos requeridos (OB) y opcionales (OP) para el sujeto SUJ-D04.                | Sistema CAE |
| 6 | IN-I04   | CLC-09           | CLC-D01 solicita al Técnico PRL la aportación de los documentos faltantes para TRABAJADOR_AUTÓNOMO.             | Sistema CAE |
| 7 | FIL-P01  | ACT-01           | El Técnico PRL accede a la interfaz de subida (FIL-P01) con el selector de sujeto activo para SUJ-D04.         | Técnico PRL |
| 8 | FIL-G01  | FIL-01           | FIL-G01 valida que el campo sujetoId está presente y corresponde a un trabajadorAutónomo registrado.            | Sistema CAE |
| 9 | FIL-P02  | FIL-03 (Sí)      | FIL-G01 confirma validez; FIL-P02 comprueba que el tipo de documento es admisible para SUJ-D04.                 | Sistema CAE |
| 10 | FIL-G04  | FIL-05           | FIL-G04 evalúa si OCR está habilitado para el documento aportado.                                               | Sistema CAE |
| 11 | FIL-D01  | FIL-05a (sin OCR) | El documento se almacena en FIL-D01 sin procesamiento OCR (OCR off o no requerido para este tipo).              | Sistema CAE |
| 12 | FIL-D02  | FIL-06           | FIL-D01 genera los metadatos del documento (FIL-D02) para revisión del Admin CAE.                               | Sistema CAE |
| 13 | FIL-G03  | FIL-08           | FIL-G03 recibe el documento para revisión y aprobación/rechazo por Admin CAE.                                   | Admin CAE   |
| 14 | FIL-S04  | FIL-09 (aprueba) | Admin CAE aprueba el documento; estado transiciona a aprobado (FIL-S04).                                        | Admin CAE   |
| 15 | OUT-O16  | OUT-D16b         | FIL-S04 actualiza OUT-O16 con estado aprobado para el sujeto SUJ-D04; semáforo refleja el nuevo estado.         | Sistema CAE |
| 16 | OUT-O16  | OUT-D16d         | OUT-O16 retroalimenta a ACT-A03 el semáforo actualizado para el sujeto trabajadorAutónomo del proveedor.        | Sistema CAE |

---

## Flujos alternativos

| Paso | Nodo    | Flujo                        | Siguiente | Vista                                    | Descripción |
|------|---------|------------------------------|-----------|------------------------------------------|-------------|
| 8    | FIL-G01 | :error — sujetoId ausente (SUJ-D04) | FIL-S01   | Mensaje de error: campo sujetoId requerido para TRABAJADOR_AUTÓNOMO | El Técnico PRL intenta subir un documento para trabajadorAutónomo sin informar sujetoId. FIL-G01 detecta ausencia del campo y bloquea el envío redirigiendo a FIL-S01. |
| 8    | FIL-G01 | :error — sujetoId ausente (SUJ-D06) | FIL-S01   | Mensaje de error: campo centroTrabajoId requerido para CENTRO_DE_TRABAJO | El Técnico PRL intenta subir un documento para centroTrabajo sin informar centroTrabajoId. FIL-G01 rechaza el envío. |
| 8    | FIL-G01 | :error — sujetoId ausente (SUJ-D07) | FIL-S01   | Mensaje de error: campo eventoCoordinacionId requerido para EVENTO_COORDINACIÓN | El Técnico PRL intenta subir un documento para eventoCoordinacion sin informar eventoCoordinacionId. FIL-G01 rechaza el envío. |
| 9    | FIL-P02 | :error — tipo doc no admisible      | FIL-S01   | Mensaje de error: tipo de documento no válido para el sujeto seleccionado | FIL-P02 detecta que el tipo de documento no está en la lista de admisibles para el sujeto (OB/OP vacío en CAT-D04 para esa combinación). Redirige a FIL-S01. |
| 3    | CAT-D04 | :omit — flag NA para el sujeto     | —         | Sin solicitud de documento (no requerido) | CAT-D04 devuelve flag=NA para la combinación sujeto+tipo en el escenario activo. El documento no es requerido: CLC-D01 no lo incluye en la lista y no se solicita al Técnico PRL. |
| 10   | FIL-G04 | :ocr — OCR pendiente (SUJ-D04)     | FIL-S02   | Indicador de procesamiento OCR en curso   | FIL-G04 determina que OCR está habilitado para el tipo de documento. El documento transiciona a FIL-S02 (OCR pendiente) y luego a FIL-S03 (OCR validado) antes de pasar a revisión FIL-G03. |
| 14   | FIL-G03 | :warning — rechazo por Admin CAE   | FIL-S05   | Notificación de rechazo con motivo        | Admin CAE rechaza el documento aportado para SUJ-D04/SUJ-D06/SUJ-D07. FIL-G03 transiciona a FIL-S05. OUT-D16 actualiza semáforo. Técnico PRL es notificado para subsanación. |
| 15   | FIL-S04 | :warning — documento por vencer    | AL-P01    | Alerta anticipada de vencimiento          | El documento aprobado para el sujeto nuevo está próximo a vencer. FIL-S04 emite señal AL-D01 hacia AL-P01, que genera alerta AL-V01 para ACT-A01. |

---

## Tests

| ID | Proceso | Nodo | Flujo | Tipo | Actor | Precondición | Descripción |
|----|---------|------|-------|------|-------|--------------|-------------|
| T-P-12-SUJ-D04-happy-01 | P-12 | SUJ-D04 → CLC-P04 | Happy path | E2E (Playwright) | Técnico PRL + Admin CAE | Proveedor activo. SUJ-D04 registrado con sujetoId válido. CAT-D04 con flags OB para trabajadorAutónomo en el escenario activo. | Verificar que al registrar un TRABAJADOR_AUTÓNOMO, CLC-D01 calcula correctamente los documentos requeridos, FIL-P01 muestra el selector con SUJ-D04 activo, y tras subida y aprobación, OUT-O16 refleja estado aprobado en semáforo. |
| T-P-12-SUJ-D06-happy-01 | P-12 | SUJ-D06 → CLC-P04 | Happy path | E2E (Playwright) | Técnico PRL + Admin CAE | Proveedor activo. SUJ-D06 registrado con centroTrabajoId válido. CAT-D04 con flags OB para centroTrabajo. | Verificar que al registrar un CENTRO_DE_TRABAJO, CLC-D01 calcula los documentos requeridos, la subida con centroTrabajoId válido pasa FIL-G01, y el semáforo se actualiza en OUT-O16 tras aprobación. |
| T-P-12-SUJ-D07-happy-01 | P-12 | SUJ-D07 → CLC-P04 | Happy path | E2E (Playwright) | Técnico PRL + Admin CAE | Proveedor activo. SUJ-D07 registrado con eventoCoordinacionId válido. CAT-D04 con flags OB para eventoCoordinacion. | Verificar que al registrar un EVENTO_COORDINACIÓN, CLC-D01 calcula los documentos requeridos, la subida con eventoCoordinacionId válido pasa FIL-G01, y el semáforo se actualiza tras aprobación. |
| T-P-12-FIL-G01-error-01 | P-12 | FIL-G01 | :error — sujetoId ausente (SUJ-D04) | Integration (JUnit) | Sistema CAE | Petición POST /documentos con sujetoDocumental=trabajadorAutonomo sin campo sujetoId. | Verificar que FIL-G01 rechaza la petición con error de validación (HTTP 400 / ProblemDetail) indicando que sujetoId es requerido para TRABAJADOR_AUTÓNOMO. |
| T-P-12-FIL-G01-error-02 | P-12 | FIL-G01 | :error — sujetoId ausente (SUJ-D06) | Integration (JUnit) | Sistema CAE | Petición POST /documentos con sujetoDocumental=centroTrabajo sin campo centroTrabajoId. | Verificar que FIL-G01 rechaza la petición indicando que centroTrabajoId es requerido para CENTRO_DE_TRABAJO. |
| T-P-12-FIL-G01-error-03 | P-12 | FIL-G01 | :error — sujetoId ausente (SUJ-D07) | Integration (JUnit) | Sistema CAE | Petición POST /documentos con sujetoDocumental=eventoCoordinacion sin campo eventoCoordinacionId. | Verificar que FIL-G01 rechaza la petición indicando que eventoCoordinacionId es requerido para EVENTO_COORDINACIÓN. |
| T-P-12-FIL-P02-error-01 | P-12 | FIL-P02 | :error — tipo doc no admisible | Integration (JUnit) | Sistema CAE | SUJ-D04 activo. Tipo de documento con flag NA en CAT-D04 para la columna trabajadorAutónomo en el escenario activo. | Verificar que FIL-P02 rechaza la subida con error indicando que el tipo de documento no es admisible para el sujeto seleccionado. |
| T-P-12-CAT-D04-omit-01 | P-12 | CAT-D04 | :omit — flag NA | Unit (JUnit) | Sistema CAE | CAT-D04 configurado con flag=NA para una combinación sujeto+tipo específica en el escenario activo. | Verificar que CLC-D01 no incluye el documento con flag NA en la lista de requeridos y que no se genera solicitud hacia IN-I04 para ese tipo de documento. |
| T-P-12-CAT-D04-omit-02 | P-12 | CAT-D04 → CLC-D01 | :omit — flag NA (SUJ-D06) | Unit (JUnit) | Sistema CAE | CAT-D04 con flag=NA para centroTrabajo en un tipo de documento determinado. | Verificar que CLC-D01 excluye correctamente el documento NA del cálculo para CENTRO_DE_TRABAJO y el semáforo no lo contabiliza como faltante. |
| T-P-12-FIL-G04-ocr-01 | P-12 | FIL-G04 | :ocr — OCR pendiente (SUJ-D04) | Integration (JUnit) | Sistema CAE | OCR habilitado para el tipo de documento. Documento subido para TRABAJADOR_AUTÓNOMO. | Verificar que FIL-G04 detecta OCR requerido, el documento transiciona a FIL-S02 (OCR pendiente) y posteriormente a FIL-S03 (OCR validado) antes de llegar a FIL-G03 para revisión. |
| T-P-12-FIL-G03-warning-01 | P-12 | FIL-G03 | :warning — rechazo Admin CAE (confirmar) | E2E (Playwright) | Admin CAE | Documento pendiente de revisión para SUJ-D04. Admin CAE decide rechazar. | Verificar que al rechazar el documento, FIL-G03 transiciona a FIL-S05, se emite notificación al Técnico PRL con motivo de rechazo, y OUT-O16 actualiza el semáforo reflejando el estado rechazado. |
| T-P-12-FIL-G03-warning-02 | P-12 | FIL-G03 | :warning — rechazo Admin CAE (cancelar revisión) | E2E (Playwright) | Admin CAE | Documento pendiente de revisión para SUJ-D04. Admin CAE inicia rechazo pero cancela la acción. | Verificar que al cancelar el rechazo, el documento permanece en estado pendiente de revisión (FIL-G03) sin generar FIL-S05 ni notificación de rechazo. |
| T-P-12-FIL-S04-warning-01 | P-12 | FIL-S04 | :warning — documento por vencer | Integration (JUnit) | Sistema CAE | Documento aprobado para SUJ-D07 con fecha de vencimiento dentro de la ventana de alerta (CAT-D03, AL-D01). | Verificar que FIL-S04 emite señal hacia AL-P01, que AL-P01 genera alerta AL-V01 hacia ACT-A01 informando del documento próximo a vencer para EVENTO_COORDINACIÓN. |
| T-P-12-FIL-S04-warning-02 | P-12 | FIL-S04 | :warning — alerta por vencer (cancelar acción) | E2E (Playwright) | Técnico PRL | Alerta de vencimiento generada para documento de SUJ-D06. Técnico PRL visualiza la alerta. | Verificar que la alerta es visible en AL-V01, que el Técnico PRL puede descartarla sin efecto sobre el estado del documento, y que el documento permanece en FIL-S04 con su fecha de vencimiento. |
| T-P-12-OUT-O16-happy-01 | P-12 | OUT-O16 | Happy path — semáforo por sujeto | Integration (JUnit) | Sistema CAE | Documentos requeridos calculados para SUJ-D04, SUJ-D06 y SUJ-D07. Al menos un documento aprobado, uno pendiente y uno vencido en distintos sujetos. | Verificar que OUT-O16 devuelve el estado de semáforo correcto para cada uno de los tres sujetos nuevos y que OUT-D16d retroalimenta a ACT-A03 con el estado actualizado. |
| T-P-12-OUT-O01-filter-01 | P-12 | FIL-D01 | Happy path — filtros extendidos | Integration (JUnit) | Técnico PRL | Documentos subidos para SUJ-D04, SUJ-D06 y SUJ-D07. | Verificar que OUT-O01 (GET /documentos) acepta filtros por sujetoDocumental=trabajadorAutonomo, centroTrabajo y eventoCoordinacion, devolviendo únicamente los documentos del sujeto solicitado. |
