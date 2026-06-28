> ⚠ Pendiente confirmación cliente — no implementar hasta validación

# P-11 · Asignación de escenario CAE a un contrato

## P-11 · Asignación de escenario CAE a un contrato

| Campo           | Valor |
|-----------------|-------|
| ID              | P-11  |
| Actor principal | Admin CAE |
| Trigger         | Admin CAE selecciona y asigna un escenario normativo CAE (SC-P01..SC-P07) a un contrato activo |
| Precondiciones  | Contrato existente sin escenario CAE asignado (o con escenario previo susceptible de cambio). Catálogo de escenarios disponible en subgrafo SCEN. CAT-D04 (paquete normativo RD 1627/1997) cargado en sistema. CLC-D01 inicializado o previamente calculado para el contrato. |
| Postcondición   | CLC-P04 resuelto con el escenario aplicable. Para SC-P01/SC-P02: CAT-D04 consultado y flags OB/OP/NA por sujeto aplicados. CLC-D01 actualizado con el conjunto de documentos requeridos según el escenario. OUT-O04 dispara cascada de actualización de la lista documental. |
| APIs usadas     | OUT-O04 (cascada actualización lista documental), OUT-O16 (semáforo cumplimiento por contrato) |
| Capacidades     | CAP-CLC-04 (resolución escenario CAE aplicable), CAP-CLC-D01 (cálculo documentos requeridos por escenario), CAP-CAT-D04 (consulta paquete normativo RD 1627/1997), CAP-OUT-04 (cascada actualización documental) |

---

## Tabla de pasos (happy path)

| #  | Nodo      | Arista                               | Acción                                                                                                                        | Actor      |
|----|-----------|--------------------------------------|-------------------------------------------------------------------------------------------------------------------------------|------------|
| 1  | SCEN      | CLC-D03                              | Admin CAE accede al subgrafo SCEN y selecciona el escenario normativo aplicable al contrato (SC-P01..SC-P07)                  | Admin CAE  |
| 2  | CLC-P04   | —                                    | Sistema resuelve CLC-P04: registra el escenario CAE seleccionado como escenario aplicable al contrato                        | Sistema    |
| 3  | SUJ       | SUJ-D01 · sujeto aplicable           | Sistema determina el sujeto aplicable (empresario titular, principal, concurrente, etc.) y lo vincula a CLC-P04               | Sistema    |
| 4  | SCEN      | SCEN-D01 · normativa construcción    | Para SC-P01 y SC-P02: sistema detecta que aplica RD 1627/1997 y referencia CAT-D04 (paquete normativo construcción)          | Sistema    |
| 5  | CAT-D04   | CAT-D06 · flags OB/OP/NA por sujeto  | CAT-D04 aplica los flags OB (obligatorio), OP (opcional) y NA (no aplica) por tipo de sujeto sobre el conjunto documental     | Sistema    |
| 6  | CLC-P04   | CLC-04                               | CLC-P04 alimenta la fase de cálculo de grupo documental (CLC-G01) con el escenario ya resuelto                               | Sistema    |
| 7  | CLC-G01   | antes · CLC-05 / durante · CLC-06    | Sistema determina la fase temporal del contrato (antes de inicio o durante) y enruta hacia CLC-S01 o CLC-S02                 | Sistema    |
| 8  | CLC-S01   | CLC-07                               | (Rama «antes») CLC-S01 consolida el conjunto documental previo al inicio del contrato y lo escribe en CLC-D01                | Sistema    |
| 9  | CLC-D01   | OUT-D12 · cascada                    | CLC-D01 actualizado dispara OUT-O04: cascada de actualización de la lista documental del contrato en todos los subsistemas    | Sistema    |
| 10 | CLC-D01   | OUT-D16a · docs requeridos           | Sistema publica vía OUT-O16 el semáforo de cumplimiento actualizado para el contrato con el nuevo escenario aplicado          | Sistema    |

---

## Flujos alternativos

| Paso | Nodo    | Flujo        | Siguiente | Vista                                          | Descripción |
|------|---------|--------------|-----------|------------------------------------------------|-------------|
| 1    | SCEN    | :error       | SCEN      | Pantalla selección escenario — error validación | El escenario seleccionado no está activo o no es compatible con los datos del contrato (p. ej., SC-P01 seleccionado pero el contrato no tiene marcador de obra de construcción). El sistema muestra error de validación y no avanza a CLC-P04. Admin CAE debe revisar los datos del contrato antes de reasignar. |
| 2    | CLC-P04 | :warning     | CLC-P04   | Modal confirmación — escenario existente       | El contrato ya tiene un escenario CAE asignado previamente. El sistema alerta al Admin CAE indicando el escenario actual y el nuevo propuesto. Se requiere confirmación explícita para sobreescribir. |
| 2    | CLC-P04 | :warning     | SCEN      | Modal confirmación — escenario existente       | Admin CAE cancela la sobreescritura tras ver el modal de confirmación. El sistema mantiene el escenario anterior sin modificar CLC-D01. |
| 4    | CAT-D04 | :omit        | CLC-P04   | (sin interacción de usuario)                   | Para escenarios SC-P03..SC-P07 (RD 171/2004, lógica CAE general), CAT-D04 no se consulta. El sistema omite la rama SCEN-D01 y continúa directamente desde CLC-P04 → CLC-G01 aplicando únicamente los flags del catálogo general (CAT-D02, CAT-D03). |
| 6    | CLC-G01 | :error       | CLC-P04   | Pantalla detalle contrato — error cálculo      | CLC-G01 no puede determinar la fase temporal del contrato (fecha inicio no definida). El sistema registra el error, no actualiza CLC-D01 y notifica al Admin CAE que debe completar los datos del contrato antes de finalizar la asignación de escenario. |
| 9    | CLC-D01 | :warning     | CLC-D01   | Panel documentos requeridos — cambio de escenario | El cambio de escenario elimina documentos que estaban en estado «aprobado» en el escenario anterior y los marca como «no aplicable» en el nuevo. El sistema advierte al Admin CAE del impacto antes de confirmar la cascada (OUT-O04). |
| 9    | CLC-D01 | :warning     | SCEN      | Panel documentos requeridos — cambio de escenario | Admin CAE cancela la cascada tras ver el aviso de impacto en documentos aprobados. El sistema revierte CLC-P04 al escenario anterior y no modifica CLC-D01. |

---

## Tests

| ID                                    | Proceso | Nodo    | Flujo    | Tipo        | Actor     | Precondición                                                                                           | Descripción |
|---------------------------------------|---------|---------|----------|-------------|-----------|--------------------------------------------------------------------------------------------------------|-------------|
| T-P-11-CLC-P04-happy-01               | P-11    | CLC-P04 | happy    | E2E         | Admin CAE | Contrato activo sin escenario asignado. Subgrafo SCEN disponible con SC-P03..SC-P07 activos.           | Verificar que Admin CAE puede seleccionar SC-P03 (EMPRESARIO_PRINCIPAL) y el sistema resuelve CLC-P04, actualiza CLC-D01 y dispara OUT-O04. |
| T-P-11-CAT-D04-happy-01               | P-11    | CAT-D04 | happy    | E2E         | Admin CAE | Contrato de obra de construcción sin escenario. CAT-D04 cargado con flags OB/OP/NA.                   | Verificar que al seleccionar SC-P01 (CONSTRUCCION_RD_1627_CON_PROYECTO) el sistema consulta CAT-D04, aplica los flags por sujeto y los incorpora en CLC-D01. |
| T-P-11-CAT-D04-happy-02               | P-11    | CAT-D04 | happy    | E2E         | Admin CAE | Contrato de obra sin proyecto. CAT-D04 cargado.                                                        | Verificar que SC-P02 (CONSTRUCCION_RD_1627_SIN_PROYECTO) también referencia CAT-D04 y produce un conjunto documental distinto al de SC-P01 (diferencia sin proyecto). |
| T-P-11-CLC-D01-happy-01               | P-11    | CLC-D01 | happy    | Integración | Sistema   | CLC-P04 resuelto con SC-P05. CLC-G01 determina fase «durante».                                         | Verificar que CLC-S02 (rama «durante») consolida el conjunto documental correcto para SC-P05 (CONCURRENCIA_CENTRO_AJENO) y lo persiste en CLC-D01. |
| T-P-11-CLC-D01-happy-02               | P-11    | CLC-D01 | happy    | Integración | Sistema   | CLC-D01 actualizado tras asignación de SC-P06.                                                          | Verificar que OUT-O04 dispara la cascada de actualización y OUT-O16 refleja el semáforo de cumplimiento actualizado para el contrato. |
| T-P-11-SCEN-error-01                  | P-11    | SCEN    | :error   | E2E         | Admin CAE | Contrato sin marcador de obra de construcción. Admin CAE intenta asignar SC-P01.                       | Verificar que el sistema rechaza la asignación con error de validación, no modifica CLC-P04 y muestra mensaje de ayuda indicando la incompatibilidad. |
| T-P-11-CLC-P04-warning-01             | P-11    | CLC-P04 | :warning | E2E         | Admin CAE | Contrato con SC-P03 ya asignado. Admin CAE selecciona SC-P04 para sobreescribir.                       | Verificar que el sistema muestra modal de confirmación indicando el escenario actual (SC-P03) y el nuevo (SC-P04) antes de proceder. |
| T-P-11-CLC-P04-warning-02             | P-11    | CLC-P04 | :warning | E2E         | Admin CAE | Contrato con SC-P03 ya asignado. Modal de confirmación visible.                                         | Verificar que al cancelar en el modal, el sistema mantiene SC-P03 como escenario activo y CLC-D01 no se modifica. |
| T-P-11-CAT-D04-omit-01                | P-11    | CAT-D04 | :omit    | Integración | Sistema   | Contrato con escenario SC-P06 (EMPRESARIO_TITULAR_SIN_TRABAJADORES_ONTIME). SCEN-D01 no activado.     | Verificar que el flujo omite la consulta de CAT-D04 y resuelve CLC-D01 usando únicamente CAT-D02 y CAT-D03, sin flags de RD 1627/1997. |
| T-P-11-CLC-G01-error-01               | P-11    | CLC-G01 | :error   | E2E         | Admin CAE | Contrato con fecha de inicio no definida. CLC-P04 resuelto con SC-P07.                                 | Verificar que CLC-G01 no puede determinar la fase temporal, el sistema no actualiza CLC-D01 y muestra al Admin CAE el campo «fecha inicio» como requerido para completar la asignación. |
| T-P-11-CLC-D01-warning-01             | P-11    | CLC-D01 | :warning | E2E         | Admin CAE | Contrato con SC-P04 activo y 2 documentos en estado «aprobado». Admin CAE cambia a SC-P07.             | Verificar que el sistema muestra aviso de impacto indicando qué documentos aprobados quedarán como «no aplicable» con el nuevo escenario, antes de confirmar la cascada. |
| T-P-11-CLC-D01-warning-02             | P-11    | CLC-D01 | :warning | E2E         | Admin CAE | Mismo estado que T-P-11-CLC-D01-warning-01. Aviso de impacto visible.                                  | Verificar que al cancelar, el sistema revierte CLC-P04 al escenario SC-P04 anterior y los documentos aprobados mantienen su estado sin cambios. |

---
