# V-OUT-O07-ok · Histórico de versiones de un documento

| Campo             | Valor                                                                 |
|-------------------|-----------------------------------------------------------------------|
| ID Vista          | V-OUT-O07-ok                                                         |
| Proceso origen    | P-09 · Histórico de versiones de documento                          |
| Nodo              | OUT-O07                                                              |
| Flujo             | :ok                                                                  |
| Actor             | ACT-A01 · Técnico PRL · ACT-A02 · Admin CAE                        |
| Pantalla anterior | Detalle de documento → [Ver histórico] · V-FIL-S04-ok → [Ver histórico] |
| Pantalla siguiente| V-FIL-P01-ok (subir nueva versión) · Detalle de versión específica  |

---

## Qué muestra

- Título: "Historial de versiones — {nombre del documento}"
- Metadatos del documento: tipo, proveedor, sujeto, campo `requiereOcr` (visible si la API devuelve versión ≥ 3.1 del contrato)
- Badge "Requiere OCR" si `requiereOcr=true` en los metadatos (OUT-O02)
- Versión actual resaltada visualmente (fila con énfasis)
- Número total de versiones: "N versiones encontradas"
- Indicador "Versión única" si el documento tiene exactamente una versión
- Tabla de versiones con las columnas:

| Columna               | Descripción                                                        |
|-----------------------|--------------------------------------------------------------------|
| Versión               | Número de versión (1, 2, 3…)                                      |
| Estado                | Estado del documento en esa versión (ej. Aprobado, Rechazado, Pendiente) |
| Fecha de subida       | Timestamp ISO-8601 de cuando se subió                             |
| Actor que subió       | Identificador del usuario que realizó la subida                   |
| Fecha de aprobación / rechazo | Timestamp cuando se resolvió la revisión; vacío si pendiente |
| Revisor               | Identificador del revisor; vacío si no ha sido revisado           |
| Resultado de auditoría | Enlace o indicador de evento en FIL-D03 si existe                |

- Las versiones con estado FIL-S07 (eliminado lógico) se muestran con badge diferenciado y enlace a su evento de auditoría en FIL-D03

---

## Acciones disponibles

| Acción (CTA)                  | Destino                                         | Condición                                      |
|-------------------------------|-------------------------------------------------|------------------------------------------------|
| [Subir nueva versión]         | → V-FIL-P01-ok precargado con tipo y proveedor | Siempre disponible para ACT-A01 y ACT-A02      |
| [Descargar versión N]         | → GET /documentos/{id}/blob?version={N}         | Solo si la versión NO tiene estado FIL-S07     |
| [Ver evento de auditoría]     | → FIL-D03 entrada correspondiente              | Solo si existe evento de auditoría para esa versión |
| [Volver]                      | → Detalle del documento                         | Siempre disponible                             |

---

## Reglas de comportamiento

- La lista de versiones se obtiene de `GET /documentos/{id}/versiones` (OUT-O07) ordenada de versión 1 a N (ascendente).
- Los metadatos del documento se obtienen de `GET /documentos/{id}` (OUT-O02).
- Las versiones con estado FIL-S07 (eliminado lógico) son visibles en el histórico; no se eliminan físicamente.
- El botón [Descargar versión N] está deshabilitado para versiones en estado FIL-S07.
- Si el documento tiene exactamente una versión, se muestra el indicador "Versión única" en la cabecera.
- Si `requiereOcr=true` en los metadatos (disponible en v3.1 del contrato), se muestra badge "Requiere OCR" junto al título o en los metadatos; si el campo no está presente (contrato anterior), no se muestra nada.
- Si no hay ninguna versión (lista vacía), se muestra el mensaje: "Este documento no tiene versiones registradas."

---

## Navegación

```
detalle-documento:ok → [Ver histórico] → V-OUT-O07-ok → [Subir nueva versión] → V-FIL-P01-ok
V-FIL-S04-ok → [Ver histórico] → V-OUT-O07-ok → [Volver] → detalle-documento:ok
V-OUT-O07-ok → [Descargar versión N] → GET /documentos/{id}/blob?version={N}
V-OUT-O07-ok → [Ver evento de auditoría] → FIL-D03 entrada
```
