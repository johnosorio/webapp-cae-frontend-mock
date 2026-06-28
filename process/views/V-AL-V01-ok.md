# V-AL-V01-ok · Dashboard de alertas por proveedor

| Campo             | Valor                                                                          |
|-------------------|--------------------------------------------------------------------------------|
| ID Vista          | V-AL-V01-ok                                                                   |
| Proceso origen    | P-06 · Alertas                                                                |
| Nodo              | AL-V01                                                                        |
| Flujo             | :ok                                                                           |
| Actor             | ACT-A01 · Técnico PRL                                                         |
| Pantalla anterior | Dashboard principal → [Ver alertas] / notificación in-app de nueva alerta     |
| Pantalla siguiente| V-FIL-P01-ok (subir doc para resolver alerta) / V-FIL-G03-ok (revisar doc pendiente) |

---

## Qué muestra

- Tabla/lista de alertas activas agrupadas por proveedor (cada proveedor es un grupo expandible)
- Columnas de cada alerta:
  - **Proveedor** — nombre y CIF
  - **Tipo** — badge de color: `1 · POR VENCER` (naranja) / `2 · AUSENTE` (rojo) / `3 · CADUCADO` (rojo oscuro)
  - **Sujeto** — subtipo afectado: contrato / trabajador / vehículo / trabajador autónomo / centro de trabajo / evento de coordinación
  - **Tipo de documento** — nombre del tipo documental requerido
  - **Fecha de vencimiento** (tipo 1 y 3) o **Fecha de detección** (tipo 2)
  - **Acción sugerida** — texto breve: "Subir nueva versión" / "Subir documento faltante" / "Renovar urgente"
- Badges numéricos en cabecera de sección:
  - `POR VENCER (N)` · `AUSENTE (N)` · `CADUCADO (N)` · `TOTAL (N)`
- Panel de filtros rápidos (tipo y sujeto) en la parte superior
- Botón de acción por fila: [Subir documento] o [Revisar documento]
- Indicador de última actualización (timestamp de la última llamada a GET /alertas)

---

## Acciones disponibles

| Acción (CTA)            | Destino                          | Condición                               |
|-------------------------|----------------------------------|-----------------------------------------|
| [Subir documento]       | → V-FIL-P01-ok precargado        | Disponible en alertas tipo 1, 2 y 3     |
| [Revisar documento]     | → V-FIL-G03-ok                   | Solo alertas tipo 1 (doc existe)        |
| [Filtrar]               | → V-AL-V01-filter                | Siempre disponible                      |
| [Exportar]              | Descarga CSV                     | Siempre disponible                      |
| Click en fila alerta 1  | → V-AL-P01-ok                    | Alerta tipo 1 — POR VENCER             |
| Click en fila alerta 2  | → V-AL-P02-ok                    | Alerta tipo 2 — AUSENTE                |
| Click en fila alerta 3  | → V-AL-P03-ok                    | Alerta tipo 3 — CADUCADO               |

---

## Reglas de comportamiento

- Los datos provienen de `GET /alertas` (OUT-O13): retorna solo alertas activas de proveedores activos.
- Las alertas de proveedores dados de baja no aparecen en esta vista (BJ-D03 las desactivó); si el usuario intenta acceder a ellas directamente, se redirige a V-AL-V01-deactivate.
- Las alertas se agrupan por proveedor; cada grupo es expandible/colapsable. Por defecto expandidos.
- T-X (ventana de alerta previa al vencimiento) es configurable en CAT-D03 — valor exacto pendiente de confirmar (Q49–Q58 PENDIENTE).
- Si no hay alertas activas: mensaje "No hay alertas activas en este momento" con icono de estado OK.
- Si la llamada a GET /alertas falla: mensaje de error "No se pudieron cargar las alertas. Inténtelo de nuevo." con botón [Reintentar].
- Los badges numéricos se actualizan al recargar la página o tras una acción de subida de documento.

---

## Navegación

```
dashboard-principal:ok → [Ver alertas] → V-AL-V01-ok → [Filtrar] → V-AL-V01-filter
                                                       → [Subir documento] → V-FIL-P01-ok
                                                       → [Revisar documento] → V-FIL-G03-ok
                                                       → click fila tipo 1 → V-AL-P01-ok
                                                       → click fila tipo 2 → V-AL-P02-ok
                                                       → click fila tipo 3 → V-AL-P03-ok
```
