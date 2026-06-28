# V-FIL-S03-omit · Documento auto-aprobado

| Campo             | Valor                                                                          |
|-------------------|--------------------------------------------------------------------------------|
| ID Vista          | V-FIL-S03-omit                                                                 |
| Proceso origen    | P-03 · Carga de documento + P-12 · Sujetos v3.1                               |
| Nodo              | FIL-S03                                                                        |
| Flujo             | :omit                                                                          |
| Actor             | ACT-A01 · Técnico PRL                                                          |
| Pantalla anterior | V-FIL-P01-ok (tras carga de tipo documental con flag autoAprobado=true en CAT-D01) |
| Pantalla siguiente| Lista de documentos del proveedor                                              |

---

## Qué muestra

- Confirmación verde con icono de aprobación: "Documento aprobado automáticamente"
- Información del documento:
  - Nombre del archivo
  - Tipo documental (ej. "Seguro de responsabilidad civil")
  - Proveedor asociado
  - Sujeto documental (según aplique: empresa, trabajador autónomo, centro de trabajo, evento de coordinación)
  - Versión del documento (ej. "Versión 1" o la siguiente si hay historial previo)
  - Estado del documento: **aprobado** (FIL-S04)
  - ID único de documento generado (ej. `DOC-2026-00488`)
- Nota informativa en tono neutro: "Este tipo de documento se aprueba automáticamente según la configuración del catálogo."
- Fecha de inicio de vigencia (calculada desde la fecha de subida o campo de fecha del formulario)
- Fecha estimada de vencimiento (calculada según la regla de caducidad del tipo documental en CAT-D01)

---

## Acciones disponibles

| Acción (CTA)           | Destino                             | Condición      |
|------------------------|-------------------------------------|----------------|
| [Ver mis documentos]   | → lista de documentos del proveedor | Siempre activo |
| [Subir otro documento] | → V-FIL-P01-ok                      | Siempre activo |

---

## Reglas de comportamiento

- Esta vista se muestra únicamente cuando el tipo documental seleccionado tiene el flag `autoAprobado=true` configurado en CAT-D01.
- El estado final del documento es FIL-S04 (aprobado), **no** FIL-S03 (cargado). El paso por FIL-S03 es transitorio e imperceptible para el usuario.
- FIL-D03 registra el evento de aprobación automática con timestamp y referencia al usuario que realizó la carga.
- El semáforo OUT-O16 del proveedor se actualiza inmediatamente tras la aprobación automática; no es necesaria ninguna acción adicional por parte de PRL o Admin CAE.
- No se muestra el mensaje de "Pendiente de revisión" porque la aprobación ya ha ocurrido.
- La fecha de vencimiento es estimada y depende de la regla de caducidad definida en CAT-D01 para el tipo documental. Si no hay regla definida, no se muestra la fecha estimada.
- No se presenta ninguna acción de revisión ni de rechazo, ya que el documento ha sido aprobado de forma definitiva por la configuración del catálogo.

---

## Navegación

```
V-FIL-P01-ok → [Carga con autoAprobado=true] → V-FIL-S03-omit → [Ver mis documentos] → lista documentos
                                                                 → [Subir otro documento] → V-FIL-P01-ok
```
