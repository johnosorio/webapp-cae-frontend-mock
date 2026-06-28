# V-AL-P01-ok · Detalle de alerta Tipo 1 — documento POR VENCER

| Campo             | Valor                                                                 |
|-------------------|-----------------------------------------------------------------------|
| ID Vista          | V-AL-P01-ok                                                          |
| Proceso origen    | P-06 · Alertas                                                       |
| Nodo              | AL-P01                                                               |
| Flujo             | :ok                                                                  |
| Actor             | ACT-A01 · Técnico PRL                                                |
| Pantalla anterior | V-AL-V01-ok → click en alerta tipo 1                                 |
| Pantalla siguiente| V-FIL-P01-ok (subir nueva versión anticipada)                        |

---

## Qué muestra

- Encabezado: "Alerta Tipo 1 — Documento por vencer" con badge naranja `POR VENCER`
- Datos del documento en riesgo:
  - Nombre del documento
  - Tipo documental
  - Proveedor (nombre y CIF)
  - Sujeto afectado (contrato / trabajador / vehículo / autónomo / centro / evento) con su identificador
  - Versión actual del documento
  - Fecha de vencimiento
- Contador de días restantes: "Vence en X días" (prominente, en naranja)
- Ventana de alerta configurada: "Esta alerta se activa T-X días antes del vencimiento" (valor T-X pendiente — Q49–Q58 PENDIENTE)
- Estado actual del documento: `APROBADO` (FIL-S04) — etiqueta verde
- Semáforo de cumplimiento: `CUMPLE` con indicador de advertencia (warning amarillo)
- Enlace de descarga del documento actual
- Sugerencia de acción: "Se recomienda subir una nueva versión antes del vencimiento para mantener la continuidad del cumplimiento."

---

## Acciones disponibles

| Acción (CTA)             | Destino                              | Condición                        |
|--------------------------|--------------------------------------|----------------------------------|
| [Subir nueva versión]    | → V-FIL-P01-ok precargado            | Siempre disponible               |
| [Descargar versión actual]| → OUT-O05 (descarga del fichero)    | Siempre disponible               |
| [Marcar como gestionada] | Descarta la alerta temporalmente     | Siempre disponible               |
| [Volver a alertas]       | → V-AL-V01-ok                        | Siempre disponible               |

---

## Reglas de comportamiento

- T-X pendiente de confirmar (Q49–Q58); la ventana exacta no está definida aún.
- El documento sigue siendo válido (estado FIL-S04 — APROBADO); la alerta es preventiva, no bloqueante.
- La alerta no bloquea el servicio ni cambia el semáforo a rojo; el semáforo OUT-O16 permanece en `CUMPLE` con advertencia visual (warning amarillo).
- [Marcar como gestionada] silencia la alerta temporalmente hasta la próxima ejecución del worker de alertas; no resuelve el riesgo de vencimiento.
- Si se sube una nueva versión (V-FIL-P01-ok) y es aprobada, la alerta tipo 1 desaparece del dashboard.
- Si llega la fecha de vencimiento sin nueva versión aprobada, la alerta escala a tipo 3 (CADUCADO) y el estado del documento pasa a FIL-S06.

---

## Navegación

```
V-AL-V01-ok:ok → click alerta tipo 1 → V-AL-P01-ok → [Subir nueva versión] → V-FIL-P01-ok
                                                     → [Volver a alertas] → V-AL-V01-ok
```
