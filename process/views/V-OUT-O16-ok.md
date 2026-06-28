# V-OUT-O16-ok · Semáforo de cumplimiento — CUMPLE

| Campo             | Valor                                                                        |
|-------------------|------------------------------------------------------------------------------|
| ID Vista          | V-OUT-O16-ok                                                                 |
| Proceso origen    | P-05 · Consulta de cumplimiento CAE (semáforo)                              |
| Nodo              | OUT-O16                                                                      |
| Flujo             | :ok                                                                          |
| Actor             | ACT-A03 · Portal de Proveedores / ACT-A01 · Técnico PRL                     |
| Pantalla anterior | Dashboard principal o consulta directa GET /proveedores/{id}/cumplimiento   |
| Pantalla siguiente| → lista de documentos del proveedor \| → V-OUT-O16-partial (filtrado) \| → dashboard |

---

## Qué muestra

- **Indicador visual semáforo verde** con etiqueta "CUMPLE" en tipografía destacada.
- **Datos del proveedor consultado**: nombre, CIF, ID interno, fecha de última actualización del semáforo.
- **Resumen de cumplimiento**: "Todos los documentos requeridos están aprobados y vigentes."
- **Lista de documentos agrupados por sujeto documental** (expandible por sección):
  - PROVEEDOR (SUJ-D01)
  - CONTRATO / SERVICIO / OBRA (SUJ-D02) — uno por cada contrato activo
  - TRABAJADORES (SUJ-D03) — agrupados por contrato
  - VEHÍCULOS / EQUIPOS / MAQUINARIA (SUJ-D05)
  - TRABAJADORES AUTÓNOMOS (SUJ-D04) — nuevo v3.1
  - CENTROS DE TRABAJO (SUJ-D06) — nuevo v3.1
  - EVENTOS DE COORDINACIÓN (SUJ-D07) — nuevo v3.1
- Para cada documento: nombre del tipo, estado "aprobado ✓", fecha de vencimiento, revisor que aprobó.
- **Sección "Avisos"** (badge amarillo, solo si `warnings` no está vacío): lista de documentos próximos a vencer dentro de la ventana T-X (ver V-FIL-S04-warning). El semáforo permanece verde.
- **Filtros disponibles**: selector de ámbito (contratoId, trabajadorId, vehiculoId, trabajadorAutonomoId, centroTrabajoId, eventoCoordinacionId).
- Fecha y hora de la última evaluación del semáforo.

---

## Acciones disponibles

| Acción (CTA)                    | Destino                    | Condición                                           |
|---------------------------------|----------------------------|-----------------------------------------------------|
| [Filtrar por contrato]          | → V-OUT-O16-partial        | Siempre activo cuando hay contratos                |
| [Filtrar por trabajador]        | → V-OUT-O16-partial        | Siempre activo cuando hay trabajadores             |
| [Ver avisos de vencimiento]     | → V-FIL-S04-warning        | Solo visible si `warnings` no está vacío           |
| [Expandir sección {sujeto}]     | → expande la sección       | Siempre activo                                     |
| [Exportar informe]              | → descarga PDF             | Siempre activo                                     |
| [Ver todos los documentos]      | → lista documentos proveedor | Siempre activo                                  |

---

## Reglas de comportamiento

- `cumple=true` requiere que **TODOS** los documentos de `CLC-D01` estén en estado FIL-S04 (aprobado) y **NINGUNO** en estado FIL-S06 (vencido).
- Si hay documentos en estado FIL-S02 (OCR pendiente, solo cuando `CAE_OCR_ENABLED=true`), el semáforo refleja `cumple=false` hasta que el OCR se resuelva.
- Si `warnings` contiene documentos próximos a vencer, se muestra el badge amarillo en la sección "Avisos" pero el semáforo permanece verde.
- El semáforo se calcula en tiempo real combinando `CLC-D01` (docs requeridos) + `FIL-S04` (aprobados) + `FIL-S06` (vencidos).
- Los filtros opcionales permiten consultar el cumplimiento para un ámbito concreto sin abandonar esta vista.
- Accesible para ACT-A01 (cae-equipo-prl) y ACT-A03 (Portal de Proveedores vía OUT-D16d).

---

## Navegación

```
Dashboard → [Ver semáforo proveedor X]
  → GET /proveedores/{id}/cumplimiento
    cumple=true → V-OUT-O16-ok
    cumple=false → V-OUT-O16-no-cumple
    404 → V-OUT-O16-error

V-OUT-O16-ok → [Filtrar por contrato C1] → V-OUT-O16-partial
V-OUT-O16-ok → [Ver avisos] → V-FIL-S04-warning
V-OUT-O16-ok → [Ver todos los documentos] → lista documentos del proveedor
```
