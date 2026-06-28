# V-RK-P01-error · Error de sincronización — Portal de Proveedores no disponible

| Campo             | Valor                                                                          |
|-------------------|--------------------------------------------------------------------------------|
| ID Vista          | V-RK-P01-error                                                                 |
| Proceso origen    | P-01 · Homologación y gestión de riesgo                                        |
| Nodo              | RK-P01                                                                         |
| Flujo             | :error                                                                         |
| Actor             | Sistema (CRON) · visible a ACT-A02 · Admin CAE                                 |
| Pantalla anterior | Ejecución CRON BJ-P01 → llamada IN-I01 al Portal de Proveedores falla          |
| Pantalla siguiente| Dashboard de sistema (admin) · Reintento en próximo ciclo CRON                 |

---

## Qué muestra

- Alerta de sistema (nivel error) con encabezado "Sincronización de proveedores fallida"
- Descripción del error recibido: "Portal de Proveedores no responde" o "Timeout de conexión" (según tipo de fallo)
- Lista de proveedores afectados por la sincronización fallida (nombre, CIF, ID interno)
- Fecha y hora del último intento de sincronización exitoso
- Estado actual del proceso: "PENDIENTE — reintento programado en el próximo ciclo CRON"
- Nota aclaratoria: "No se han creado ni modificado registros RK-D01 parciales"
- Nota de pendiente: "Q44 — comportamiento de reintento pendiente de definición"
- Sin impacto sobre documentos existentes: documentos previamente validados mantienen su estado

---

## Acciones disponibles

| Acción (CTA)             | Destino                                        | Condición                              |
|--------------------------|------------------------------------------------|----------------------------------------|
| [Reintentar ahora]       | → dispara nueva sincronización manual via BJ-P01 | Solo visible para rol `cae-admin`    |
| [Ver log de errores]     | → panel de logs del sistema                    | Solo visible para rol `cae-admin`      |
| [Volver al dashboard]    | → dashboard de administración                  | Siempre visible                        |

---

## Reglas de comportamiento

- Esta vista es visible exclusivamente para el rol `cae-admin`; los usuarios con rol `cae-equipo-prl` no acceden al panel de sincronización.
- Q44 pendiente: el comportamiento de reintento automático (número de intentos, intervalo, notificación al admin) no está definitivamente especificado; no implementar lógica de reintento hasta que Q44 esté cerrado.
- No se crea ningún registro RK-D01 parcial ni con estado incompleto; o la sincronización completa con éxito o queda en estado PENDIENTE hasta el próximo ciclo.
- El estado PENDIENTE no bloquea la operación del sistema; los niveles de riesgo existentes permanecen sin cambio.
- El botón [Reintentar ahora] dispara BJ-P01 manualmente fuera del ciclo CRON; solo disponible para `cae-admin`.
- Si el reintento manual tiene éxito, la vista transiciona a V-RK-D01-ok para los proveedores sincronizados.
- Si el reintento manual falla de nuevo, la vista muestra el nuevo error acumulado (fecha del nuevo intento fallido).
- La vista no genera alerta AL-P01 por sí misma; el comportamiento de alerta ante fallos de sincronización está pendiente de Q44.

---

## Navegación

```
BJ-P01/IN-I01 [CRON, fallo] → V-RK-P01-error
  → [Reintentar ahora]    → BJ-P01 manual → V-RK-D01-ok (si éxito) | V-RK-P01-error (si fallo)
  → [Ver log de errores]  → panel de logs del sistema
  → [Volver al dashboard] → dashboard de administración
  → [próximo ciclo CRON]  → reintento automático (comportamiento pendiente Q44)
```
