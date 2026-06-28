# V-AL-P03-ok · Detalle de alerta Tipo 3 — documento CADUCADO

| Campo             | Valor                                                                 |
|-------------------|-----------------------------------------------------------------------|
| ID Vista          | V-AL-P03-ok                                                          |
| Proceso origen    | P-06 · Alertas                                                       |
| Nodo              | AL-P03                                                               |
| Flujo             | :ok                                                                  |
| Actor             | ACT-A01 · Técnico PRL                                                |
| Pantalla anterior | V-AL-V01-ok → click en alerta tipo 3 / V-FIL-S06-ok                 |
| Pantalla siguiente| V-FIL-P01-ok (subir nueva versión)                                   |

---

## Qué muestra

- Encabezado: "Alerta Tipo 3 — Documento caducado" con badge rojo oscuro `CADUCADO`
- Aviso urgente destacado: "Este documento ya no es válido. El proveedor se encuentra en situación de incumplimiento."
- Datos del documento vencido:
  - Nombre del documento
  - Tipo documental
  - Proveedor (nombre y CIF)
  - Sujeto afectado (contrato / trabajador / vehículo / autónomo / centro / evento)
  - Versión del documento vencido
- Fecha de caducidad superada: "Venció el {fecha}" con indicador de días transcurridos desde el vencimiento
- Estado del documento: `VENCIDO — INVÁLIDO` (FIL-S06) — etiqueta roja
- Semáforo de cumplimiento: `NO CUMPLE — documento vencido` (rojo)
- Enlace al historial del documento para consulta de versiones anteriores

---

## Acciones disponibles

| Acción (CTA)                  | Destino                              | Condición         |
|-------------------------------|--------------------------------------|-------------------|
| [Subir nueva versión urgente] | → V-FIL-P01-ok precargado            | Siempre disponible|
| [Ver historial del documento] | → V-OUT-O07-ok                       | Siempre disponible|
| [Volver a alertas]            | → V-AL-V01-ok                        | Siempre disponible|

---

## Reglas de comportamiento

- Esta alerta se origina por la transición de estado FIL-S04 → FIL-S06 (aprobado → vencido), que activó AL-01 → AL-P03.
- `cumple = false` en OUT-O16 mientras no haya una nueva versión aprobada del documento.
- Es la alerta de mayor urgencia del sistema; tiene prioridad visual sobre tipos 1 y 2.
- El proveedor queda en estado de incumplimiento hasta que se aporte una nueva versión del documento y sea aprobada (FIL-S04).
- El preload de V-FIL-P01-ok incluye: tipo documental y sujeto del documento caducado.
- Si se sube una nueva versión y es aprobada, la alerta tipo 3 desaparece y el semáforo vuelve a `CUMPLE` (si no hay otras alertas activas).
- Si la nueva versión es rechazada (FIL-S05), la alerta tipo 3 permanece activa y el semáforo sigue en `NO CUMPLE`.
- No es posible reactivar ni "ignorar" una alerta tipo 3; solo se resuelve con nueva versión aprobada.

---

## Navegación

```
V-AL-V01-ok:ok → click alerta tipo 3 → V-AL-P03-ok → [Subir nueva versión urgente] → V-FIL-P01-ok
                                                     → [Ver historial del documento] → V-OUT-O07-ok
                                                     → [Volver a alertas] → V-AL-V01-ok
V-FIL-S06-ok → transición FIL-S04→FIL-S06 → V-AL-P03-ok (acceso desde notificación in-app)
```
