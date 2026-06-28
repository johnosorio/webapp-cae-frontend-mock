# Proceso P-07 · Sincronización CRON y baja de proveedor

<!-- Generado automáticamente — fuente: v3.1-cae-flujo-negocio.mmd -->
<!-- Fecha: 2026-06-25 -->

---

## P-07 · Sincronización CRON y baja de proveedor

| Campo           | Valor |
|-----------------|-------|
| ID              | P-07  |
| Actor principal | Sistema (ACT-A03 — Portal de Proveedores / CRON scheduler) |
| Trigger         | CRON scheduler — ejecución periódica automática sin intervención humana |
| Precondiciones  | Portal de Proveedores accesible (IN-I01); proveedor registrado en el sistema CAE |
| Postcondición   | Datos de proveedor sincronizados; nivel de riesgo recalculado si aplica; proveedor dado de baja lógica si inactivo; auditoría registrada en FIL-D03 |
| APIs usadas     | IN-I01 (sync proveedores), OUT-O15 (PATCH /proveedores/{id}/baja) |
| Capacidades     | CAP-BJ-01 (CRON sync proveedores), CAP-BJ-02 (recálculo nivel riesgo), CAP-BJ-03 (baja lógica proveedor), CAP-AL-01 (desactivación alertas) |

---

## Tabla de pasos — Happy path A: cambio de nivel de riesgo

| #  | Nodo    | Arista   | Acción                                                                                       | Actor     |
|----|---------|----------|----------------------------------------------------------------------------------------------|-----------|
| 1  | BJ-P01  | BJ-00    | CRON se activa. El sistema llama a IN-I01 para sincronizar la lista de proveedores desde Portal de Proveedores (ACT-A03). | Sistema   |
| 2  | BJ-G01  | BJ-01    | Gateway evalúa si cambió el nivel de riesgo del proveedor X respecto al valor almacenado en RK-D05. | Sistema   |
| 3  | BJ-P02  | BJ-02    | Nivel de riesgo ha cambiado (Sí). El sistema comprueba si el proveedor tiene trabajadores directos sin contrato activo. Solo en ese caso procede al recálculo. | Sistema   |
| 4  | CLC-D01 | BJ-D01   | BJ-P02 actualiza CLC-D01: se recalcula el conjunto de documentos requeridos para el proveedor afectado (no retroactivo sobre contratos existentes). | Sistema   |
| 5  | RK-D05  | BJ-D02   | BJ-P02 escribe en RK-D05: se registra el cambio de nivel de riesgo (origen, actor sistema, fecha, motivo de cambio). | Sistema   |
| 6  | FIL-D03 | AUD-D05  | BJ-G01 genera entrada de auditoría en FIL-D03 por cambio de riesgo detectado en sincronización CRON. | Sistema   |

---

## Tabla de pasos — Happy path B: baja de proveedor inactivo

| #  | Nodo    | Arista   | Acción                                                                                       | Actor     |
|----|---------|----------|----------------------------------------------------------------------------------------------|-----------|
| 1  | BJ-P01  | BJ-00    | CRON se activa. El sistema llama a IN-I01 y detecta que el proveedor figura como inactivo en Portal de Proveedores. | Sistema   |
| 2  | BJ-P03  | BJ-03    | El sistema ejecuta la baja lógica del proveedor (proveedor inactivo · BJ-03). Se actualiza el estado interno del proveedor. | Sistema   |
| 3  | AL-V01  | BJ-D03   | BJ-P03 desactiva todas las alertas activas vinculadas al proveedor dado de baja (BJ-D03 · desactiva), evitando falsos positivos. | Sistema   |
| 4  | OUT-O15 | OUT-D15  | BJ-P03 invoca OUT-O15 (PATCH /proveedores/{id}/baja) para persistir el estado de baja lógica del proveedor. | Sistema   |

---

## Flujos alternativos

| Paso | Nodo    | Flujo               | Siguiente | Vista     | Descripción |
|------|---------|---------------------|-----------|-----------|-------------|
| 2    | BJ-G01  | :omit · sin_cambio  | —         | Sin acción visible | El nivel de riesgo no ha cambiado respecto al valor almacenado en RK-D05. No se recalcula documentación. La sincronización termina sin efectos secundarios; solo se actualiza la marca de última sincronización. |
| 3    | BJ-P02  | :omit · sin_trabajadores_directos | — | Sin acción visible | El proveedor cuyo riesgo cambió no tiene trabajadores directos sin contrato activo. No se recalcula CLC-D01 ni se escribe en RK-D05 (no aplica recálculo no retroactivo). El cambio queda registrado únicamente en la auditoría de BJ-G01. |
| 2    | BJ-P03  | :error · portal_inaccesible | — | Sin acción (PENDIENTE Q44) | Portal de Proveedores no está accesible durante la ejecución CRON. La sincronización no puede completarse. El sistema registra el error y deja el proceso en estado PENDIENTE. No se ejecuta baja ni recálculo. **Q44: pendiente definir política de reintento y notificación de fallo.** |

---

## Tests

| ID                                  | Proceso | Nodo    | Flujo                          | Tipo        | Actor   | Precondición                                                                 | Descripción |
|-------------------------------------|---------|---------|--------------------------------|-------------|---------|------------------------------------------------------------------------------|-------------|
| T-P-07-BJ-P01-happy-01              | P-07    | BJ-P01  | happy path A                   | Integración | Sistema | Portal de Proveedores accesible; proveedor existente con nivel de riesgo previo almacenado en RK-D05 | Verificar que el CRON lanza BJ-P01 y llama a IN-I01 correctamente; la respuesta de sincronización se procesa sin error. |
| T-P-07-BJ-G01-happy-02             | P-07    | BJ-G01  | happy path A · cambio_riesgo   | Integración | Sistema | Nivel de riesgo del proveedor en Portal difiere del almacenado en RK-D05    | Verificar que BJ-G01 detecta la diferencia y enruta a BJ-P02 (arista BJ-02 · Sí). |
| T-P-07-BJ-P02-happy-03             | P-07    | BJ-P02  | happy path A · recalculo       | Integración | Sistema | Proveedor tiene al menos un trabajador directo sin contrato activo           | Verificar que BJ-P02 invoca el recálculo en CLC-D01 y escribe el cambio en RK-D05 (aristas BJ-D01 y BJ-D02). |
| T-P-07-FIL-D03-happy-04            | P-07    | FIL-D03 | happy path A · auditoria       | Integración | Sistema | Cambio de nivel de riesgo detectado en BJ-G01                               | Verificar que se genera una entrada de auditoría en FIL-D03 con origen CRON, actor sistema, fecha y motivo (arista AUD-D05). |
| T-P-07-BJ-P03-happy-05             | P-07    | BJ-P03  | happy path B · baja            | Integración | Sistema | Portal de Proveedores devuelve proveedor con estado inactivo                 | Verificar que BJ-P01 enruta a BJ-P03 (arista BJ-03 · proveedor inactivo) y que se ejecuta la baja lógica. |
| T-P-07-AL-V01-happy-06             | P-07    | AL-V01  | happy path B · desactiva_alertas | Integración | Sistema | Proveedor dado de baja tiene alertas activas en AL-V01                      | Verificar que BJ-P03 desactiva todas las alertas del proveedor via arista BJ-D03 · desactiva → AL-V01. |
| T-P-07-OUT-O15-happy-07            | P-07    | OUT-O15 | happy path B · patch_baja      | Integración | Sistema | Proveedor inactivo procesado en BJ-P03                                      | Verificar que se llama a OUT-O15 (PATCH /proveedores/{id}/baja) y el estado del proveedor queda marcado como baja lógica en la base de datos. |
| T-P-07-BJ-G01-omit-sin_cambio-01   | P-07    | BJ-G01  | :omit · sin_cambio             | Integración | Sistema | Nivel de riesgo del proveedor en Portal coincide con RK-D05                 | Verificar que BJ-G01 no enruta a BJ-P02 y que no se generan escrituras en CLC-D01 ni RK-D05. La sincronización finaliza sin efectos secundarios. |
| T-P-07-BJ-P02-omit-sin_trabajadores-01 | P-07 | BJ-P02 | :omit · sin_trabajadores_directos | Integración | Sistema | Nivel de riesgo cambió pero el proveedor no tiene trabajadores directos sin contrato activo | Verificar que BJ-P02 detecta la ausencia de trabajadores directos sin contrato y NO actualiza CLC-D01 ni RK-D05. El cambio solo queda en la auditoría de BJ-G01. |
| T-P-07-BJ-P03-error-portal_inaccesible-01 | P-07 | BJ-P03 | :error · portal_inaccesible   | Integración | Sistema | Portal de Proveedores no responde durante la ejecución CRON (timeout o error HTTP) | Verificar que el sistema registra el error, no ejecuta baja ni recálculo, y deja el proceso en estado PENDIENTE (Q44). No se generan efectos secundarios parciales. |

---

## Notas de implementación

1. **No retroactividad (BJ-P02):** el recálculo de documentación solo aplica a trabajadores directos *sin contrato activo* en el momento de la sincronización. Los contratos ya en curso no se modifican aunque cambie el nivel de riesgo del proveedor.

2. **Baja lógica (BJ-P03):** la baja no elimina registros históricos. Solo desactiva el proveedor y sus alertas para evitar ruido operativo. Los documentos y auditorías vinculados permanecen intactos.

3. **Q44 — pendiente:** política de reintento y notificación de fallo cuando Portal de Proveedores es inaccesible. Hasta resolver Q44, el flujo `:error · portal_inaccesible` no tiene comportamiento definitivo.

4. **Auditoría completa:** todos los cambios de nivel de riesgo detectados por BJ-G01 generan entrada en FIL-D03 vía AUD-D05, independientemente de si se ejecuta recálculo o no.

5. **Semáforo downstream:** cuando BJ-P02 actualiza CLC-D01, la cadena OUT-D16a → OUT-O16 propaga el semáforo de documentación al Portal de Proveedores (ACT-A03) y al portal CAE interno (ACT-A01), tal como define el flujo general del diagrama.
