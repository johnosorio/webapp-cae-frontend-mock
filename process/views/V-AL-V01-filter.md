# V-AL-V01-filter · Dashboard de alertas — filtrado por tipo y/o sujeto

| Campo             | Valor                                                                 |
|-------------------|-----------------------------------------------------------------------|
| ID Vista          | V-AL-V01-filter                                                      |
| Proceso origen    | P-06 · Alertas                                                       |
| Nodo              | AL-V01                                                               |
| Flujo             | :filter                                                              |
| Actor             | ACT-A01 · Técnico PRL                                                |
| Pantalla anterior | V-AL-V01-ok → [Filtrar]                                              |
| Pantalla siguiente| V-FIL-P01-ok (subir doc para resolver alerta filtrada) / V-AL-V01-ok (quitar filtros) |

---

## Qué muestra

- Panel de filtros activos en cabecera: chips/etiquetas con cada filtro aplicado (p.ej. `Tipo: CADUCADO` · `Trabajador: Juan Pérez`), con botón X por chip para eliminar filtro individual
- Filtros disponibles (v3.1 — 7 filtros de sujeto):
  - **Tipo de alerta**: `1 · POR VENCER` / `2 · AUSENTE` / `3 · CADUCADO` (selección múltiple)
  - **Proveedor**: selector por nombre/CIF (`proveedorId`)
  - **Contrato**: selector (`contratoId`)
  - **Trabajador**: selector (`trabajadorId`)
  - **Vehículo**: selector (`vehiculoId`)
  - **Trabajador autónomo**: selector (`trabajadorAutonomoId`)
  - **Centro de trabajo**: selector (`centroTrabajoId`)
  - **Evento de coordinación**: selector (`eventoCoordinacionId`)
- Lista de alertas filtrada con los mismos campos que V-AL-V01-ok (proveedor, tipo, sujeto, tipo doc, fecha, acción)
- Contador de resultados: "Mostrando N alertas"
- Botón "Quitar todos los filtros"
- Si sin resultados: mensaje "No hay alertas para los filtros seleccionados"

---

## Acciones disponibles

| Acción (CTA)              | Destino                           | Condición                              |
|---------------------------|-----------------------------------|----------------------------------------|
| [Quitar todos los filtros]| → V-AL-V01-ok                     | Siempre disponible cuando hay filtros  |
| [X] por chip de filtro    | Recarga lista sin ese filtro      | Por cada filtro activo                 |
| [Subir documento]         | → V-FIL-P01-ok precargado         | Por fila de alerta en lista filtrada   |
| [Exportar resultados]     | Descarga CSV con filtros actuales | Siempre disponible                     |
| Click en fila alerta 1    | → V-AL-P01-ok                     | Alerta tipo 1 — POR VENCER            |
| Click en fila alerta 2    | → V-AL-P02-ok                     | Alerta tipo 2 — AUSENTE               |
| Click en fila alerta 3    | → V-AL-P03-ok                     | Alerta tipo 3 — CADUCADO              |

---

## Reglas de comportamiento

- Llamada: `GET /alertas?tipo=1&contratoId=X&...` — los parámetros se acumulan (AND lógico).
- Los 7 filtros de sujeto (v3.1) son acumulables entre sí y con el filtro de tipo.
- Los filtros se aplican en tiempo real (o al pulsar [Aplicar] si hay latencia notable); no se requiere botón de búsqueda explícito.
- Filtro de tipo multivalor: se puede seleccionar `1 + 3` (POR VENCER y CADUCADO simultáneamente).
- Si `tipo` no se especifica, se devuelven los tres tipos.
- Mensaje de estado vacío: "No hay alertas para los filtros seleccionados" — con botón [Quitar todos los filtros].
- Si la llamada falla: "No se pudieron cargar las alertas. Inténtelo de nuevo." con botón [Reintentar].
- El CSV exportado incluye exactamente las columnas visibles con los filtros activos y una fila de metadatos con los filtros aplicados.

---

## Navegación

```
V-AL-V01-ok:ok → [Filtrar] → V-AL-V01-filter → [Quitar todos los filtros] → V-AL-V01-ok
                                               → [Subir documento] → V-FIL-P01-ok
                                               → click fila tipo 1 → V-AL-P01-ok
                                               → click fila tipo 2 → V-AL-P02-ok
                                               → click fila tipo 3 → V-AL-P03-ok
```
