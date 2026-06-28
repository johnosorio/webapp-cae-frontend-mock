# V-AL-P02-ok · Detalle de alerta Tipo 2 — documento AUSENTE

| Campo             | Valor                                                                 |
|-------------------|-----------------------------------------------------------------------|
| ID Vista          | V-AL-P02-ok                                                          |
| Proceso origen    | P-06 · Alertas                                                       |
| Nodo              | AL-P02                                                               |
| Flujo             | :ok                                                                  |
| Actor             | ACT-A01 · Técnico PRL                                                |
| Pantalla anterior | V-AL-V01-ok → click en alerta tipo 2                                 |
| Pantalla siguiente| V-FIL-P01-ok (subir el documento faltante)                           |

---

## Qué muestra

- Encabezado: "Alerta Tipo 2 — Documento requerido ausente" con badge rojo `AUSENTE`
- Tipo de documento faltante (nombre del tipo documental obligatorio)
- Proveedor afectado (nombre y CIF)
- Sujeto afectado con subtipo explícito: contrato / trabajador / vehículo / trabajador autónomo / centro de trabajo / evento de coordinación
- Origen de la detección: "Este documento fue calculado como obligatorio por CLC-D01 para este contrato/sujeto"
- Fase del contrato en la que se detecta:
  - `ANTES_INICIO` — etiqueta roja: "Bloqueante: el servicio no puede iniciarse hasta aportar este documento"
  - `DURANTE_EJECUCION` — etiqueta naranja: "No bloqueante: el servicio está en curso pero el proveedor incumple"
- Impacto en semáforo: `NO CUMPLE` (rojo) mientras el documento falte
- Indicador de bloqueo de inicio de servicio (solo si fase = ANTES_INICIO)

---

## Acciones disponibles

| Acción (CTA)                  | Destino                                        | Condición                          |
|-------------------------------|------------------------------------------------|------------------------------------|
| [Subir documento ahora]       | → V-FIL-P01-ok precargado con tipo y sujeto   | Siempre disponible                 |
| [Ver requisitos del contrato] | → detalle CLC-D01 del contrato                 | Siempre disponible                 |
| [Volver a alertas]            | → V-AL-V01-ok                                  | Siempre disponible                 |

---

## Reglas de comportamiento

- CLC-D06 generó esta alerta a partir del cálculo CLC-D01 (documentos obligatorios para el contrato/sujeto).
- Si fase = `ANTES_INICIO`: el servicio está bloqueado; remite a V-CLC-G01-antes para resolver el bloqueo. El botón [Subir documento ahora] es el camino principal para desbloquear.
- Si fase = `DURANTE_EJECUCION`: la alerta es periódica y no bloqueante, pero el semáforo marca `NO CUMPLE` hasta que se aporte y apruebe el documento.
- El preload de V-FIL-P01-ok incluye: tipo documental faltante y sujeto afectado, para evitar errores de selección al subir.
- Una vez subido y aprobado el documento, la alerta tipo 2 desaparece del dashboard y el semáforo vuelve a `CUMPLE` (si no hay otras alertas activas).
- Si el documento subido es rechazado (FIL-S05), la alerta tipo 2 permanece activa.

---

## Navegación

```
V-AL-V01-ok:ok → click alerta tipo 2 → V-AL-P02-ok → [Subir documento ahora] → V-FIL-P01-ok
                                                     → [Ver requisitos del contrato] → detalle CLC-D01
                                                     → [Volver a alertas] → V-AL-V01-ok
```
