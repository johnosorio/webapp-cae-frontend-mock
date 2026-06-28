# V-OUT-O07-with-deleted · Histórico de versiones con entradas eliminadas lógicamente

| Campo             | Valor                                                                          |
|-------------------|--------------------------------------------------------------------------------|
| ID Vista          | V-OUT-O07-with-deleted                                                        |
| Proceso origen    | P-09 · Histórico de versiones de documento                                   |
| Nodo              | OUT-O07                                                                       |
| Flujo             | :with-deleted                                                                 |
| Actor             | ACT-A01 · Técnico PRL · ACT-A02 · Admin CAE                                 |
| Pantalla anterior | V-OUT-O07-ok (el histórico contiene al menos una versión con estado FIL-S07) |
| Pantalla siguiente| Detalle de evento de auditoría FIL-D03 (AUD-D03)                            |

---

## Qué muestra

- El historial completo del documento, incluyendo las versiones con estado FIL-S07 (eliminado lógico)
- Las entradas en estado FIL-S07 se presentan con:
  - Badge rojo: "Eliminado lógico"
  - Motivo de eliminación (según el campo registrado en el evento de auditoría AUD-D03)
  - Fecha y hora de la eliminación (timestamp ISO-8601)
  - Actor que ejecutó la eliminación (identificador de usuario)
  - Enlace "Ver auditoría" apuntando al evento AUD-D03 en FIL-D03 para esa versión
- Las versiones activas (no FIL-S07) se muestran con su comportamiento normal, incluyendo botón de descarga habilitado
- Nota informativa en la parte superior o pie del histórico: "Los registros eliminados lógicamente son visibles solo en el histórico y auditoría; no pueden descargarse."
- El resto de columnas de la tabla coincide con V-OUT-O07-ok: versión, estado, fecha de subida, actor que subió, fecha de aprobación/rechazo, revisor, resultado de auditoría

---

## Acciones disponibles

| Acción (CTA)                              | Destino                                          | Condición                                                       |
|-------------------------------------------|--------------------------------------------------|-----------------------------------------------------------------|
| [Ver auditoría de {versión eliminada}]    | → FIL-D03 evento AUD-D03 de esa versión         | Solo disponible para versiones con estado FIL-S07              |
| [Subir nueva versión]                     | → V-FIL-P01-ok                                  | Siempre disponible para ACT-A01 y ACT-A02                      |
| [Descargar versión N]                     | → GET /documentos/{id}/blob?version={N}          | Solo para versiones SIN estado FIL-S07; deshabilitado en FIL-S07 |
| [Volver]                                  | → V-OUT-O07-ok                                  | Siempre disponible                                             |

---

## Reglas de comportamiento

- Las versiones con estado FIL-S07 son visibles en el histórico porque la eliminación lógica no borra el registro físico de FIL-D01.
- El botón [Descargar versión N] está deshabilitado para todas las versiones con estado FIL-S07; si el usuario intenta la descarga directa vía URL, el endpoint devuelve HTTP 410 Gone.
- Las versiones FIL-S07 solo son accesibles (visibles) para los roles `cae-admin` y `cae-equipo-prl`; ningún otro actor puede ver esta vista.
- El evento AUD-D03 en FIL-D03 contiene: actor que ejecutó la eliminación, timestamp de la operación y motivo registrado. Si el evento AUD-D03 no existe por inconsistencia de datos, se muestra el mensaje: "Evento de auditoría no disponible para esta versión."
- Si todas las versiones del documento son FIL-S07, el histórico las muestra todas con sus badges y la nota informativa; el botón [Subir nueva versión] sigue habilitado.
- Esta vista es una variante de V-OUT-O07-ok y comparte el mismo endpoint `GET /documentos/{id}/versiones`; la diferencia es puramente de presentación cuando la respuesta contiene ítems con estado FIL-S07.

---

## Navegación

```
V-OUT-O07-ok → [versión con FIL-S07 detectada] → V-OUT-O07-with-deleted
V-OUT-O07-with-deleted → [Ver auditoría de {versión eliminada}] → FIL-D03:AUD-D03
V-OUT-O07-with-deleted → [Subir nueva versión] → V-FIL-P01-ok
V-OUT-O07-with-deleted → [Volver] → V-OUT-O07-ok
```
