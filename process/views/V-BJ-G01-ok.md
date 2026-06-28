# V-BJ-G01-ok · Sincronización CRON — cambio de nivel de riesgo detectado

| Campo             | Valor                                                                     |
|-------------------|---------------------------------------------------------------------------|
| ID Vista          | V-BJ-G01-ok                                                               |
| Proceso origen    | P-07 · Baja lógica y recálculo automático de riesgo (CRON)               |
| Nodo              | BJ-G01                                                                    |
| Flujo             | :ok                                                                       |
| Actor             | ACT-A02 · Admin CAE (lectura de log) — ejecución por Sistema (CRON)      |
| Pantalla anterior | Ejecución periódica CRON BJ-P01                                           |
| Pantalla siguiente| V-RK-D01-ok (detalle del cambio) · log de auditoría del sistema          |

---

## Qué muestra

- Entrada de log con etiqueta: **"Sincronización CRON completada"**
- Nombre y CIF del proveedor afectado
- Cambio de nivel detectado: nivel anterior → nivel nuevo (p.ej. "B → C")
- Fecha y hora exacta de la sincronización (ISO 8601)
- Resultado de la evaluación del proveedor:
  - "¿Tiene trabajadores directos sin contrato activo?" → Sí / No
  - Si Sí: "Recálculo de documentación ejecutado (BJ-P02 invocado)"
  - Si No: "Solo se registró el cambio de nivel — sin recálculo de documentación"
- Estado de actualización de CLC-D01: "Semáforo actualizado" / "Sin cambio en semáforo"
- Evento de auditoría AUD-D05 registrado en FIL-D03: "Registrado ✓"

---

## Acciones disponibles

| Acción (CTA)                  | Destino                           | Condición                                    |
|-------------------------------|-----------------------------------|----------------------------------------------|
| [Ver histórico de cambios]    | → tabla RK-D05 del proveedor      | Siempre disponible                           |
| [Ver semáforo actualizado]    | → V-OUT-O16-ok                    | Solo si el semáforo fue actualizado          |
| [Volver al log]               | → panel de logs del sistema       | Siempre disponible                           |

---

## Reglas de comportamiento

- **Visibilidad**: esta vista es accesible exclusivamente para el rol `cae-admin`. El rol `cae-equipo-prl` no tiene acceso al log de sincronizaciones CRON.
- **Flujo :omit**: si BJ-G01 evalúa que el nivel de riesgo del proveedor no ha cambiado respecto al valor registrado en el sistema, el recálculo BJ-P02 es omitido y la entrada de log lo indica con el texto "Sin cambio de nivel detectado — recálculo omitido".
- **Portal inaccesible**: si durante la ejecución del CRON el Portal de Proveedores es inaccesible, el estado de la entrada de log se muestra como **PENDIENTE** (referencia Q44) y se reintentará en el siguiente ciclo.
- **Entrada de auditoría**: el evento AUD-D05 se registra siempre, independientemente de si hubo o no cambio de nivel (trazabilidad completa de la ejecución CRON).
- **Sin acción manual requerida**: esta vista es informativa. No expone controles de edición ni aprobación.

---

## Navegación

```
BJ-P01:cron → [Evaluación completada] → V-BJ-G01-ok → [Ver histórico] → RK-D05
                                                      → [Ver semáforo]  → V-OUT-O16-ok
                                                      → [Volver al log] → panel-logs-sistema
```
