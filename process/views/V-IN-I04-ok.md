# V-IN-I04-ok · Progreso de carga masiva de documentos

| Campo             | Valor                                                                 |
|-------------------|-----------------------------------------------------------------------|
| ID Vista          | V-IN-I04-ok                                                          |
| Proceso origen    | P-10 · Carga masiva de documentos                                   |
| Nodo              | IN-I04                                                               |
| Flujo             | :ok                                                                  |
| Actor             | ACT-A01 · Técnico PRL                                               |
| Pantalla anterior | Solicitud batch lanzada (ACT-03 → IN-I04)                           |
| Pantalla siguiente| V-FIL-S03-ok (por cada documento completado) · V-FIL-P01-ok (para docs que fallaron) |

---

## Qué muestra

- Título: "Carga masiva en progreso"
- Barra de progreso general: "N de M documentos completados"
- Nota de estado asíncrono (Q48 PENDIENTE): "El comportamiento asíncrono de esta operación no está confirmado. El estado puede actualizarse al recargar la página."
- Lista de documentos del batch con su estado individual por fila:

| Columna           | Descripción                                                           |
|-------------------|-----------------------------------------------------------------------|
| Tipo de documento | Tipo del documento solicitado en el ítem del batch                   |
| Proveedor         | Proveedor al que pertenece el ítem                                   |
| Estado            | `pendiente` · `en proceso` · `cargado` · `fallido`                  |
| Detalle           | Motivo del fallo si estado = `fallido`; vacío en otros estados       |
| Acción            | CTA contextual según el estado del ítem                              |

- Los documentos con estado `fallido` se resaltan en rojo con el motivo del fallo
- Los documentos omitidos por flag NA en CAT-D04 se muestran con indicador amarillo: "Omitido — no aplica para este sujeto"
- Documentos completados con estado `cargado` se muestran en verde con enlace a su detalle (V-FIL-S03-ok)

---

## Acciones disponibles

| Acción (CTA)                          | Destino                                         | Condición                                              |
|---------------------------------------|-------------------------------------------------|--------------------------------------------------------|
| [Subir doc fallido → {tipo}]          | → V-FIL-P01-ok individual para ese tipo        | Solo visible en ítems con estado `fallido`            |
| [Actualizar estado]                   | → recarga GET /documentos?batchId={id}          | Siempre disponible mientras el batch no haya finalizado |
| [Ver todos mis documentos]            | → Lista de documentos del proveedor             | Siempre disponible                                     |
| [Ver detalle → {tipo cargado}]        | → V-FIL-S03-ok del documento completado         | Solo visible en ítems con estado `cargado`            |

---

## Reglas de comportamiento

- El batch se procesa de forma individual por ítem: un fallo en un ítem no bloquea el procesamiento de los demás.
- Cada ítem del batch pasa independientemente por FIL-P01 → FIL-G01 → FIL-P02.
- Los ítems con flag NA en CAT-D04 para la combinación escenario/sujeto son omitidos antes de iniciar FIL-P01; aparecen en la lista con el indicador "Omitido — no aplica para este sujeto" y no generan ningún registro en FIL-D01.
- Q48 PENDIENTE: no está confirmado si la vista se actualiza en tiempo real (polling/WebSocket) o si el usuario debe pulsar [Actualizar estado] manualmente. La nota informativa lo advierte explícitamente.
- Si todos los ítems del batch finalizan (ya sea `cargado` u `omitido`), la barra de progreso llega al 100% y se muestra el mensaje: "Carga masiva finalizada."
- Si todos los ítems fallan, se muestra el mensaje: "Todos los documentos del batch fallaron. Revise los motivos y vuelva a intentarlo individualmente."
- El campo `batchId` se usa para agrupar y consultar el estado del batch vía GET /documentos?batchId={id}.

---

## Navegación

```
ACT-03:solicitud-batch → IN-I04 → V-IN-I04-ok
V-IN-I04-ok → [Subir doc fallido → {tipo}] → V-FIL-P01-ok
V-IN-I04-ok → [Ver detalle → {tipo cargado}] → V-FIL-S03-ok
V-IN-I04-ok → [Actualizar estado] → V-IN-I04-ok (recargada)
V-IN-I04-ok → [Ver todos mis documentos] → lista-documentos-proveedor:ok
```
