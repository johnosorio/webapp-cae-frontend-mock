## P-14 · Consulta de matriz normativa CAT-D04

| Campo           | Valor                                                                                     |
|-----------------|-------------------------------------------------------------------------------------------|
| ID              | P-14                                                                                      |
| Actor principal | Admin CAE / Técnico PRL                                                                   |
| Trigger         | Usuario solicita la matriz normativa RD 1627/1997 vía GET /tipos-documento/matriz         |
| Precondiciones  | Usuario autenticado con rol `cae-admin` o `cae-equipo-prl`; catálogo CAT-D04 inicializado |
| Postcondición   | Se devuelve la matriz de flags OB/OP/NA (48 tipos × 7 sujetos × escenario solicitado)     |
| APIs usadas     | OUT-O17                                                                                   |
| Capacidades     | CAP-14 (consulta matriz normativa), CAP-02 (consulta catálogo tipos documentales)         |

---

### Tabla de pasos (happy path)

| # | Nodo     | Arista   | Acción                                                                                          | Actor           |
|---|----------|----------|-------------------------------------------------------------------------------------------------|-----------------|
| 1 | ACT-A01  | ACT-02   | Admin CAE o Técnico PRL invoca GET /tipos-documento/matriz (sin filtros o con filtros opcionales)| Admin CAE / PRL |
| 2 | CAT-D01  | CAT-04   | El sistema localiza el catálogo maestro de tipos documentales CAT-D01                            | Sistema         |
| 3 | CAT-D04  | CAT-05   | El sistema carga el paquete normativo CAT-D04 (RD 1627/1997): flags OB/OP/NA por tipo × sujeto × escenario | Sistema |
| 4 | CAT-D04  | CAT-05   | El sistema enriquece cada entrada con metadatos CAT-D05 (plazoInicio, plazoPresentacion, quienAprueba, renovacionNormativaDias, requiereOcr, bloqueanteAnteInicio) | Sistema |
| 5 | OUT-O17  | —        | OUT-O17 devuelve la matriz completa (o filtrada) en formato JSON con escenarioCae, sujeto, tipos[] | Sistema        |

---

### Flujos alternativos

| Paso | Nodo    | Flujo                  | Siguiente | Vista                          | Descripción                                                                                                         |
|------|---------|------------------------|-----------|--------------------------------|---------------------------------------------------------------------------------------------------------------------|
| 1    | OUT-O17 | :filter_scenario       | OUT-O17   | Matriz filtrada por escenario  | El usuario pasa `?escenarioCae=SC-P01`; el sistema filtra CAT-D04 al escenario construcción con proyecto y devuelve solo los tipos aplicables |
| 1    | OUT-O17 | :filter_subject        | OUT-O17   | Matriz filtrada por sujeto     | El usuario pasa `?sujeto=trabajadorAutonomo`; el sistema filtra CAT-D04 al sujeto indicado y devuelve solo los tipos de ese sujeto            |
| 5    | OUT-O17 | :empty_result          | OUT-O17   | Lista vacía (200 OK)           | La combinación escenario/sujeto no tiene tipos documentales aplicables; se devuelve `tipos: []` con HTTP 200, no 404                          |
| 2    | CAT-D04 | :update                | CAT-D01   | Catálogo actualizado           | Admin CAE actualiza el catálogo (ACT-05 → CAT-D01 → CAT-D04); el sistema invalida la caché de CAT-D04 y CAT-D05 antes de la próxima consulta  |

---

### Tests

| ID                              | Proceso | Nodo    | Flujo              | Tipo       | Actor       | Precondición                                                     | Descripción                                                                                                                         |
|---------------------------------|---------|---------|--------------------|------------|-------------|------------------------------------------------------------------|-------------------------------------------------------------------------------------------------------------------------------------|
| T-P-14-OUT-O17-happy-01         | P-14    | OUT-O17 | happy path         | Integración| Admin CAE   | Catálogo CAT-D04 inicializado con 48 tipos × 7 sujetos × SC-P01/SC-P02 | GET /tipos-documento/matriz sin filtros devuelve HTTP 200 con array de 48 × 7 entradas con flag OB/OP/NA y metadatos CAT-D05      |
| T-P-14-OUT-O17-filter_scenario-01 | P-14  | OUT-O17 | :filter_scenario   | Integración| Técnico PRL | Catálogo CAT-D04 inicializado; escenario SC-P01 tiene tipos definidos | GET /tipos-documento/matriz?escenarioCae=SC-P01 devuelve HTTP 200 solo con tipos del escenario SC-P01                              |
| T-P-14-OUT-O17-filter_subject-01  | P-14  | OUT-O17 | :filter_subject    | Integración| Técnico PRL | Catálogo CAT-D04 inicializado; sujeto trabajadorAutonomo tiene tipos definidos | GET /tipos-documento/matriz?sujeto=trabajadorAutonomo devuelve HTTP 200 solo con tipos aplicables al sujeto indicado              |
| T-P-14-OUT-O17-empty_result-01    | P-14  | OUT-O17 | :empty_result      | Integración| Admin CAE   | Combinación escenario SC-P07 + sujeto empresa no tiene tipos documentales | GET /tipos-documento/matriz?escenarioCae=SC-P07&sujeto=empresa devuelve HTTP 200 con `tipos: []` (no 404)                        |
| T-P-14-CAT-D04-update-01          | P-14  | CAT-D04 | :update            | Integración| Admin CAE   | Catálogo CAT-D04 en caché; Admin ejecuta ACT-05 para actualizar CAT-D01 | Tras actualización de CAT-D01 vía ACT-05, la siguiente consulta OUT-O17 refleja los nuevos datos (caché invalidada)               |
| T-P-14-OUT-O17-happy-02           | P-14  | OUT-O17 | happy path         | Contrato   | Admin CAE   | Catálogo inicializado                                            | La respuesta JSON incluye los campos `escenarioCae`, `sujeto` y array `tipos[]` con `id`, `nombre`, `flag`, `plazoInicio`, `requiereOcr`, `bloqueanteAnteInicio` |
| T-P-14-OUT-O17-filter_scenario-02 | P-14  | OUT-O17 | :filter_scenario   | E2E        | Técnico PRL | Usuario autenticado con rol `cae-equipo-prl`                     | Técnico PRL con rol `cae-equipo-prl` puede consultar la matriz filtrada por escenario SC-P02 sin error 403                          |
| T-P-14-OUT-O17-filter_subject-02  | P-14  | OUT-O17 | :filter_subject    | Seguridad  | —           | Usuario no autenticado                                           | GET /tipos-documento/matriz sin token devuelve HTTP 401                                                                             |
