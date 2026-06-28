# Proceso P-05 · Consulta de cumplimiento CAE (semáforo)

## P-05 · Consulta de cumplimiento CAE (semáforo)

| Campo           | Valor |
|-----------------|-------|
| ID              | P-05  |
| Actor principal | ACT-A03 (Portal de Proveedores) / ACT-A01 (Técnico PRL) |
| Trigger         | Consulta del estado de cumplimiento de un proveedor, contrato, trabajador, trabajador autónomo, vehículo, centro de trabajo o evento de coordinación |
| Precondiciones  | El proveedor existe en el sistema; CLC-D01 (conjunto de documentos requeridos) está calculado para el sujeto consultado |
| Postcondición   | El actor recibe resultado binario CUMPLE / NO CUMPLE con detalle de documentos faltantes o vencidos por sujeto |
| APIs usadas     | OUT-O16 (`GET /proveedores/{id}/cumplimiento`), CLC-D01, FIL-S04, FIL-S06 |
| Capacidades     | CAP-OUT-16 |

---

## Tabla de pasos (happy path)

| # | Nodo     | Arista      | Acción                                                                                                   | Actor              |
|---|----------|-------------|----------------------------------------------------------------------------------------------------------|--------------------|
| 1 | ACT-A03  | —           | El Portal de Proveedores (o ACT-A01) inicia la consulta de cumplimiento para el proveedor X              | ACT-A03 / ACT-A01  |
| 2 | OUT-O16  | OUT-D16a    | El sistema recibe la petición `GET /proveedores/{id}/cumplimiento`; carga CLC-D01 (docs requeridos para el sujeto) | Sistema       |
| 3 | CLC-D01  | OUT-D16b    | El sistema evalúa FIL-S04: verifica que todos los documentos requeridos tienen estado `aprobado`         | Sistema            |
| 4 | FIL-S04  | OUT-D16c    | El sistema evalúa FIL-S06: verifica que ningún documento aprobado se encuentra en estado `vencido`       | Sistema            |
| 5 | FIL-S06  | OUT-D16c    | Se consolida el resultado: si todos los docs están aprobados y ninguno vencido → CUMPLE; en caso contrario → NO CUMPLE con lista de docs faltantes/vencidos por sujeto | Sistema |
| 6 | OUT-O16  | OUT-D16d    | El sistema devuelve la respuesta al Portal de Proveedores (semáforo verde = CUMPLE / rojo = NO CUMPLE)   | Sistema            |
| 7 | ACT-A03  | OUT-D16d    | El portal muestra el semáforo verde al actor; fin del proceso                                            | ACT-A03            |

---

## Flujos alternativos

### Flujos alternativos

| Paso | Nodo    | Flujo          | Siguiente       | Vista                        | Descripción |
|------|---------|----------------|-----------------|------------------------------|-------------|
| 5    | OUT-O16 | :no_cumple     | CLC-D01 / P-03  | Semáforo rojo + lista detalle | El sistema devuelve NO CUMPLE con la lista de documentos faltantes o vencidos por sujeto; el portal muestra enlace a P-03 (subida de documentos) para cada gap detectado |
| 2    | OUT-O16 | :error         | —               | Mensaje de error 404         | El proveedor con `{id}` no existe en el sistema; se devuelve HTTP 404 con ProblemDetail `https://cae.ontime.es/errors/proveedor-no-encontrado` |
| 2    | OUT-O16 | :partial       | CLC-D01         | Semáforo filtrado por contrato | Se proporciona el filtro opcional `contratoId` (o `trabajadorId`, `vehiculoId`, etc.); el sistema calcula el cumplimiento únicamente para el ámbito indicado y devuelve semáforo parcial |
| 3    | FIL-S04 | :warning       | OUT-O16         | Alerta docs próximos a vencer | Uno o más documentos están aprobados pero FIL-S04 detecta proximidad de vencimiento (AL-D01 → AL-P01); se incluye aviso en la respuesta aunque el semáforo sea verde |

---

## Tests

### Tests

| ID                             | Proceso | Nodo    | Flujo         | Tipo        | Actor              | Precondición                                                                                     | Descripción |
|--------------------------------|---------|---------|---------------|-------------|--------------------|--------------------------------------------------------------------------------------------------|-------------|
| T-P-05-OUT-O16-happy-01        | P-05    | OUT-O16 | happy path    | Integración | ACT-A03            | Proveedor X existe; todos sus docs requeridos (CLC-D01) tienen estado `aprobado` y ninguno está `vencido` | GET `/proveedores/{id}/cumplimiento` sin filtros devuelve HTTP 200 con `cumple=true` y lista de documentos vacía |
| T-P-05-OUT-O16-happy-02        | P-05    | OUT-O16 | happy path    | Integración | ACT-A01            | Proveedor X existe; técnico PRL consulta cumplimiento global                                     | GET `/proveedores/{id}/cumplimiento` por ACT-A01 devuelve HTTP 200 con `cumple=true` y semáforo verde |
| T-P-05-OUT-O16-no_cumple-01    | P-05    | OUT-O16 | :no_cumple    | Integración | ACT-A03            | Proveedor X tiene al menos un documento requerido faltante (no subido o no aprobado)             | Respuesta HTTP 200 con `cumple=false`; `missingDocs` contiene al menos un elemento con sujeto y tipo de documento |
| T-P-05-FIL-S06-no_cumple-01    | P-05    | FIL-S06 | :no_cumple    | Integración | ACT-A03            | Proveedor X tiene un documento aprobado cuya fecha de vencimiento ya pasó (`estado=vencido`)     | Respuesta HTTP 200 con `cumple=false`; `expiredDocs` contiene el documento vencido; semáforo rojo |
| T-P-05-OUT-O16-error-01        | P-05    | OUT-O16 | :error        | Integración | ACT-A03            | No existe ningún proveedor con el `{id}` enviado                                                 | Respuesta HTTP 404 con ProblemDetail `type=https://cae.ontime.es/errors/proveedor-no-encontrado` |
| T-P-05-OUT-O16-partial-01      | P-05    | OUT-O16 | :partial      | Integración | ACT-A03            | Proveedor X existe; contrato C1 asociado; docs del contrato C1 todos aprobados y no vencidos     | GET `/proveedores/{id}/cumplimiento?contratoId={c1}` devuelve HTTP 200 con `cumple=true` solo para el ámbito del contrato C1 |
| T-P-05-OUT-O16-partial-02      | P-05    | OUT-O16 | :partial      | Integración | ACT-A01            | Proveedor X existe; trabajador T1 tiene un doc faltante; resto de trabajadores cumplen           | GET `/proveedores/{id}/cumplimiento?trabajadorId={t1}` devuelve HTTP 200 con `cumple=false` y detalle solo del trabajador T1 |
| T-P-05-FIL-S04-warning-01      | P-05    | FIL-S04 | :warning      | Integración | ACT-A03            | Proveedor X tiene todos sus docs aprobados y no vencidos, pero uno vence en los próximos días (dentro de ventana de alerta de CAT-D03) | Respuesta HTTP 200 con `cumple=true`; campo `warnings` contiene el documento próximo a vencer con fecha de expiración |
| T-P-05-FIL-S04-warning-02      | P-05    | FIL-S04 | :warning      | Integración | ACT-A01            | Proveedor X con múltiples docs próximos a vencer en distintos sujetos (contrato + trabajador)    | Respuesta HTTP 200 con `cumple=true`; `warnings` lista todos los documentos en riesgo de vencimiento por sujeto |
| T-P-05-CLC-D01-happy-01        | P-05    | CLC-D01 | happy path    | Unitario    | Sistema            | CLC-D01 calculado para proveedor con ámbito `trabajadorAutonomoId`                               | El sistema carga correctamente el conjunto de documentos requeridos para el sujeto `trabajadorAutónomo` y los evalúa contra FIL-S04 y FIL-S06 |
| T-P-05-OUT-O16-partial-03      | P-05    | OUT-O16 | :partial      | Integración | ACT-A03            | Proveedor X existe; se filtra por `vehiculoId`; el vehículo tiene el paquete fijo de 3 docs (RK-D01) todos aprobados | GET `/proveedores/{id}/cumplimiento?vehiculoId={v1}` devuelve HTTP 200 con `cumple=true` para el ámbito del vehículo |
| T-P-05-OUT-O16-error-02        | P-05    | OUT-O16 | :error        | Integración | ACT-A01            | Petición con `{id}` de proveedor válido pero `contratoId` inexistente en el sistema              | Respuesta HTTP 404 con ProblemDetail indicando contrato no encontrado |
