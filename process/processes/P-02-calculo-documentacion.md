# Modelo de Proceso — Portal CAE

## P-02 · Cálculo de documentación requerida por contrato

| Campo           | Valor |
|-----------------|-------|
| ID              | P-02 |
| Actor principal | Sistema (cálculo automático; sin intervención de usuario) |
| Trigger         | Nuevo contrato registrado en el sistema, entregado por IN-I02 |
| Precondiciones  | Contrato existente con proveedor y centro de trabajo asociables; catálogo de documentos (CAT-D02, CAT-D03, CAT-D04) cargado; escenarios CAE (SCEN) y sujetos (SUJ) configurados; nivel de riesgo base accesible (RK-D03, RK-D04) |
| Postcondición   | Conjunto completo de documentos requeridos generado para los 7 sujetos (proveedor, contrato, trabajador, trabajadorAutónomo, vehículo, centroTrabajo, eventoCoordinación); documentos faltantes notificados vía IN-I04; OUT-O04 actualizado en cascada |
| APIs usadas     | IN-I02 (entrada contrato), IN-I04 (solicitud docs faltantes), OUT-O04 (cascada docs requeridos), OUT-O16 (semáforo estado) |
| Capacidades     | CAP-02 (cálculo documentación requerida), CAP-03 (herencia nivel riesgo), CAP-04 (resolución escenario CAE), CAP-05 (fase de obligación), CAP-06 (notificación docs faltantes) |

---

## Tabla de pasos — happy path

| # | Nodo    | Arista  | Acción                                                                                  | Actor    |
|---|---------|---------|-----------------------------------------------------------------------------------------|----------|
| 1 | CLC-P01 | CLC-00  | Sistema recibe contrato/servicio desde IN-I02 como punto de entrada del proceso de cálculo | Sistema  |
| 2 | CLC-P02 | CLC-01  | Resolver proveedor y centro de trabajo asociados al contrato                            | Sistema  |
| 3 | CLC-P03 | CLC-02  | Determinar nivel de riesgo base efectivo aplicando herencia jerárquica (proveedor → contrato → trabajador), consultando RK-D03 y RK-D04 | Sistema  |
| 4 | CLC-P04 | CLC-03  | Determinar escenario CAE aplicable consultando subgrafo SCEN y sujeto aplicable (SUJ-D01) | Sistema  |
| 5 | CLC-G01 | CLC-04  | Evaluar fase de obligación del contrato: ¿ANTES_INICIO o DURANTE_EJECUCION?             | Sistema  |
| 6 | CLC-S01 | CLC-05 (antes) | Clasificar documentos como bloqueantes (ANTES_INICIO): sin documentación completa no se puede prestar el servicio | Sistema  |
| 7 | CLC-S02 | CLC-06 (durante) | Clasificar documentos como no bloqueantes (DURANTE_EJECUCION): incumplimiento genera alertas vía AL-P02 sin bloqueo de servicio | Sistema  |
| 8 | CLC-D01 | CLC-07 / CLC-08 | Generar conjunto de documentos requeridos por sujeto (7 sujetos) aplicando flags OB/OP/NA de CAT-D04, catálogos CAT-D02 y CAT-D03 | Sistema  |
| 9 | IN-I04  | CLC-09  | Notificar documentos faltantes solicitando su aportación                                | Sistema  |
| 10 | OUT-O04 | OUT-D12 | Actualizar en cascada el estado de documentos requeridos en el sistema                  | Sistema  |

---

## Flujos alternativos

| Paso | Nodo    | Flujo       | Siguiente | Vista                          | Descripción |
|------|---------|-------------|-----------|--------------------------------|-------------|
| 2    | CLC-P02 | :error      | —         | Error: proveedor no encontrado | El proveedor referenciado en el contrato no existe en el Portal CAE; el cálculo se interrumpe y se registra error de resolución. El contrato queda en estado pendiente de corrección de datos maestros. |
| 3    | CLC-P03 | :error      | CLC-P03 (nivel por defecto) | Advertencia: nivel de riesgo no definido | No se encuentra nivel de riesgo base para la jerarquía proveedor→contrato→trabajador. El sistema aplica el nivel de riesgo por defecto configurado (fallback) y continúa el cálculo; se registra traza de advertencia. |
| 5    | CLC-G01 | :antes      | CLC-S01   | Bloqueo: documentación incompleta ANTES_INICIO | El contrato está en fase ANTES_INICIO y faltan documentos bloqueantes. El servicio no puede iniciarse hasta completar la documentación requerida. Se genera alerta de bloqueo. |
| 5    | CLC-G01 | :durante    | CLC-S02 → AL-P02 | Aviso: documentos pendientes DURANTE_EJECUCION | El contrato está en fase DURANTE_EJECUCION y hay documentos pendientes. El servicio continúa activo pero se generan alertas (AL-P02) para el equipo PRL sin bloqueo inmediato. |

---

## Tests

| ID | Proceso | Nodo | Flujo | Tipo | Actor | Precondición | Descripción |
|----|---------|------|-------|------|-------|--------------|-------------|
| T-P-02-CLC-P01-happy-01 | P-02 | CLC-P01 | happy path | E2E | Sistema | Contrato válido entregado por IN-I02 con proveedor y centro de trabajo existentes | Verificar que al recibir un contrato válido por IN-I02 el sistema inicia el flujo de cálculo y el nodo CLC-P01 queda registrado como punto de entrada |
| T-P-02-CLC-P02-happy-01 | P-02 | CLC-P02 | happy path | Integración | Sistema | Contrato con proveedor y centro de trabajo con registros activos en BD | Verificar que CLC-P02 resuelve correctamente el proveedor y centro de trabajo del contrato y propaga los datos a CLC-P03 |
| T-P-02-CLC-P03-happy-01 | P-02 | CLC-P03 | happy path | Integración | Sistema | Proveedor con nivel de riesgo definido; RK-D03 y RK-D04 disponibles | Verificar que CLC-P03 aplica la herencia jerárquica (proveedor → contrato → trabajador) y determina el nivel de riesgo efectivo correcto |
| T-P-02-CLC-P04-happy-01 | P-02 | CLC-P04 | happy path | Integración | Sistema | Escenario CAE configurado en subgrafo SCEN; sujeto aplicable definido en SUJ | Verificar que CLC-P04 determina el escenario CAE correcto y lo vincula al contrato para el cálculo posterior |
| T-P-02-CLC-G01-happy-01 | P-02 | CLC-G01 | happy path | Integración | Sistema | Contrato en fase ANTES_INICIO con documentos completos | Verificar que CLC-G01 evalúa correctamente la fase y enruta a CLC-S01 cuando la fase es ANTES_INICIO |
| T-P-02-CLC-G01-happy-02 | P-02 | CLC-G01 | happy path | Integración | Sistema | Contrato en fase DURANTE_EJECUCION | Verificar que CLC-G01 enruta a CLC-S02 cuando la fase es DURANTE_EJECUCION |
| T-P-02-CLC-D01-happy-01 | P-02 | CLC-D01 | happy path | E2E | Sistema | Escenario, nivel de riesgo y catálogos completos (CAT-D02, CAT-D03, CAT-D04 con flags OB/OP/NA) | Verificar que CLC-D01 genera el conjunto de documentos requeridos para los 7 sujetos (proveedor, contrato, trabajador, trabajadorAutónomo, vehículo, centroTrabajo, eventoCoordinación) con los flags correctos |
| T-P-02-CLC-D01-happy-02 | P-02 | CLC-D01 | happy path | Integración | Sistema | Cálculo completado con documentos faltantes identificados | Verificar que CLC-D01 dispara CLC-09 hacia IN-I04 notificando los documentos faltantes y que OUT-O04 se actualiza en cascada (OUT-D12) |
| T-P-02-CLC-P02-error-01 | P-02 | CLC-P02 | :error | Integración | Sistema | Contrato con referencia a proveedor inexistente en Portal CAE | Verificar que cuando CLC-P02 no puede resolver el proveedor el cálculo se interrumpe, se registra el error de resolución y el contrato queda en estado pendiente de corrección |
| T-P-02-CLC-P03-error-01 | P-02 | CLC-P03 | :error | Integración | Sistema | Contrato sin nivel de riesgo definido en ningún nivel de la jerarquía; fallback de nivel por defecto configurado | Verificar que cuando CLC-P03 no encuentra nivel de riesgo aplica el nivel por defecto, registra traza de advertencia y continúa el cálculo sin interrumpirlo |
| T-P-02-CLC-G01-antes-01 | P-02 | CLC-G01 | :antes | E2E | Sistema | Contrato en fase ANTES_INICIO con documentos bloqueantes faltantes | Verificar que el sistema genera bloqueo de inicio de servicio cuando faltan documentos en fase ANTES_INICIO y que se emite la alerta de bloqueo correspondiente |
| T-P-02-CLC-G01-antes-02 | P-02 | CLC-G01 | :antes | E2E | Sistema | Contrato en fase ANTES_INICIO con todos los documentos bloqueantes presentes y válidos | Verificar que cuando todos los documentos bloqueantes están disponibles en fase ANTES_INICIO el sistema no genera bloqueo y avanza al cálculo completo en CLC-D01 |
| T-P-02-CLC-G01-durante-01 | P-02 | CLC-G01 | :durante | E2E | Sistema | Contrato activo en fase DURANTE_EJECUCION con documentos pendientes | Verificar que la fase DURANTE_EJECUCION con documentos pendientes genera alertas en AL-P02 sin bloquear el servicio |
| T-P-02-CLC-G01-durante-02 | P-02 | CLC-G01 | :durante | E2E | Sistema | Contrato activo en fase DURANTE_EJECUCION con documentación al día | Verificar que la fase DURANTE_EJECUCION con documentación completa no genera alertas y el servicio permanece activo sin advertencias |
