# P-08 · Cambio de nivel de riesgo y recálculo

## P-08 · Cambio de nivel de riesgo y recálculo

| Campo           | Valor |
|-----------------|-------|
| ID              | P-08  |
| Actor principal | PRL Técnico (ACT-A01) o Admin CAE (ACT-A02) |
| Trigger         | Solicitud manual de cambio de nivel de riesgo sobre una asociación proveedor/contrato, o disparo automático por sistema |
| Precondiciones  | La asociación proveedor/contrato existe y tiene un nivel de riesgo asignado (A, B, C o D); el usuario tiene rol `cae-equipo-prl` o `cae-admin` |
| Postcondición   | El nuevo nivel de riesgo queda registrado en RK-D05 (histórico); si el proveedor tiene trabajadores directos sin contrato, CLC-D01 refleja el conjunto de documentos requeridos actualizado |
| APIs usadas     | OUT-O12 (PATCH /niveles-riesgo/asociacion/{id}), OUT-O04 (cascada actualización documentos requeridos) |
| Capacidades     | CAP-RK-01 (cambio nivel riesgo), CAP-RK-02 (histórico cambios), CAP-BJ-02 (recálculo documentos requeridos) |

---

## Tabla de pasos (happy path)

| #  | Nodo     | Arista   | Acción                                                                                                   | Actor              |
|----|----------|----------|----------------------------------------------------------------------------------------------------------|--------------------|
| 1  | OUT-O12  | RK-D09   | PRL/Admin llama `PATCH /niveles-riesgo/asociacion/{id}` con el nuevo `nivelRiesgo` (A/B/C/D) y `motivo` | ACT-A01 / ACT-A02  |
| 2  | RK-D01   | OUT-D09  | Sistema recupera el nivel de riesgo actual de la asociación desde RK-D01 para validar el cambio          | Sistema            |
| 3  | OUT-O12  | —        | Sistema valida que el nuevo nivel es distinto al actual                                                   | Sistema            |
| 4  | RK-D05   | RK-D02   | Sistema registra el cambio en RK-D05: origen=`usuario`, usuario, fecha, motivo, nivel anterior y nuevo   | Sistema            |
| 5  | BJ-P02   | BJ-01    | Sistema evalúa (BJ-P02): ¿el proveedor tiene trabajadores directos sin contrato asociado?                | Sistema            |
| 6  | CLC-D01  | BJ-D01   | Si la evaluación es afirmativa: BJ-P02 recalcula y actualiza CLC-D01 (nuevo conjunto de docs requeridos) | Sistema            |
| 7  | RK-D05   | BJ-D02   | BJ-P02 registra en RK-D05 el evento de recálculo con origen=`sistema`                                   | Sistema            |
| 8  | OUT-O04  | OUT-D12  | CLC-D01 dispara la cascada de actualización de documentos requeridos vía OUT-O04                         | Sistema            |
| 9  | OUT-O12  | —        | Sistema retorna HTTP 200 con la asociación actualizada                                                   | Sistema            |

---

## Flujos alternativos

### Flujos alternativos

| Paso | Nodo    | Flujo                  | Siguiente | Vista                                  | Descripción |
|------|---------|------------------------|-----------|----------------------------------------|-------------|
| 3    | OUT-O12 | :error / same_level    | —         | HTTP 400 — Sin cambio                  | El nivel de riesgo enviado es igual al nivel actual; el sistema rechaza la operación sin efecto. No se genera entrada en RK-D05. |
| 3    | OUT-O12 | :error / validation_error | —      | HTTP 422 — Valor inválido              | El valor de `nivelRiesgo` no pertenece al catálogo válido (A/B/C/D); el sistema retorna error de validación con detalle de campos. |
| 3    | OUT-O12 | :error / retroactive_attempt | —   | HTTP 409 — No retroactivo              | Se intenta cambiar el nivel de riesgo de un contrato ya existente de forma retroactiva; la operación es rechazada porque el proceso no es retroactivo. Solo aplica a nuevos contratos o trabajadores directos sin contrato. |
| 5    | BJ-P02  | :omit / no_recalc      | RK-D05    | (sin vista — efecto silencioso)        | El proveedor no tiene trabajadores directos sin contrato; BJ-P02 no recalcula CLC-D01. Solo se registra el cambio en RK-D05 (paso 4). OUT-O04 no se dispara. |

---

## Tests

### Tests

| ID                              | Proceso | Nodo    | Flujo                  | Tipo        | Actor     | Precondición                                                                                      | Descripción |
|---------------------------------|---------|---------|------------------------|-------------|-----------|---------------------------------------------------------------------------------------------------|-------------|
| T-P-08-OUT-O12-happy-01         | P-08    | OUT-O12 | happy path             | integración | ACT-A01   | Existe asociación con nivel B; proveedor tiene trabajadores directos sin contrato                 | PRL cambia nivel de riesgo de B a C con motivo; sistema retorna 200, RK-D05 registra el cambio, CLC-D01 es recalculado y OUT-O04 dispara cascada |
| T-P-08-OUT-O12-happy-02         | P-08    | OUT-O12 | happy path             | integración | ACT-A02   | Existe asociación con nivel A; proveedor NO tiene trabajadores directos sin contrato              | Admin CAE cambia nivel de riesgo de A a D con motivo; sistema retorna 200, RK-D05 registra el cambio, BJ-P02 evalúa y omite recálculo (flujo no_recalc) |
| T-P-08-OUT-O12-same_level-01    | P-08    | OUT-O12 | :error / same_level    | integración | ACT-A01   | Existe asociación con nivel C                                                                     | PRL envía PATCH con `nivelRiesgo=C` (igual al actual); sistema retorna HTTP 400; no se crea entrada en RK-D05 |
| T-P-08-OUT-O12-validation_error-01 | P-08 | OUT-O12 | :error / validation_error | integración | ACT-A01 | Existe asociación con nivel B                                                                     | PRL envía PATCH con `nivelRiesgo=X` (valor fuera de catálogo); sistema retorna HTTP 422 con detalle del campo inválido |
| T-P-08-OUT-O12-validation_error-02 | P-08 | OUT-O12 | :error / validation_error | integración | ACT-A02 | Existe asociación con nivel A                                                                     | Admin CAE envía PATCH con cuerpo que omite el campo `motivo` (requerido); sistema retorna HTTP 422 indicando campo obligatorio |
| T-P-08-OUT-O12-retroactive_attempt-01 | P-08 | OUT-O12 | :error / retroactive_attempt | integración | ACT-A01 | Existe contrato activo con nivel de riesgo asignado; el contrato tiene documentos ya validados  | PRL intenta cambiar el nivel de riesgo sobre el contrato existente de forma retroactiva; sistema retorna HTTP 409 indicando que la operación no es retroactiva |
| T-P-08-BJ-P02-no_recalc-01      | P-08    | BJ-P02  | :omit / no_recalc      | integración | Sistema   | Existe asociación proveedor-nivel; proveedor NO tiene trabajadores directos sin contrato          | Tras cambio de nivel válido, BJ-P02 evalúa la condición y determina que no hay trabajadores directos sin contrato; CLC-D01 no se actualiza; OUT-O04 no se dispara; RK-D05 registra únicamente el cambio de nivel |
| T-P-08-RK-D05-happy-01          | P-08    | RK-D05  | happy path             | unitario    | Sistema   | Cambio de nivel procesado correctamente                                                           | Verificar que RK-D05 almacena origen, usuario ejecutor, fecha, motivo, nivel anterior y nivel nuevo con todos los campos requeridos |
| T-P-08-RK-D05-happy-02          | P-08    | RK-D05  | happy path             | unitario    | Sistema   | Recálculo ejecutado por BJ-P02                                                                    | Verificar que BJ-P02 genera una segunda entrada en RK-D05 con origen=`sistema` cuando ejecuta el recálculo de CLC-D01 |
| T-P-08-CLC-D01-happy-01         | P-08    | CLC-D01 | happy path             | integración | Sistema   | Proveedor con trabajadores directos sin contrato; nivel cambia de B a A                           | Verificar que tras el recálculo, CLC-D01 refleja el nuevo conjunto de documentos requeridos correspondiente al nivel A; los documentos del nivel B no requeridos son eliminados del conjunto |
