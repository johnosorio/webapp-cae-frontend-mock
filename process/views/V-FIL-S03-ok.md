# V-FIL-S03-ok · Documento cargado — en cola de revisión

| Campo             | Valor                                                        |
|-------------------|--------------------------------------------------------------|
| ID Vista          | V-FIL-S03-ok                                                 |
| Proceso origen    | P-03 · Carga de documento + P-12 · Sujetos v3.1             |
| Nodo              | FIL-S03                                                      |
| Flujo             | :ok                                                          |
| Actor             | ACT-A01 · Técnico PRL                                        |
| Pantalla anterior | V-FIL-P01-ok (tras carga exitosa del documento)              |
| Pantalla siguiente| V-FIL-G03-ok (cuando PRL/Admin lo revisa) · V-FIL-S04-ok (si tipo documental tiene autoAprobado=true en CAT-D01) |

---

## Qué muestra

- Confirmación verde con icono de éxito: "Documento cargado correctamente"
- Resumen del documento cargado:
  - Nombre del archivo (ej. `contrato_empresa_2026.pdf`)
  - Tipo documental (ej. "Contrato de prestación de servicios")
  - Proveedor asociado
  - Sujeto documental (empresa, trabajador autónomo, centro de trabajo, evento de coordinación según aplique)
  - Versión del documento (ej. "Versión 1", "Versión 2" si hay historial previo)
  - Fecha y hora de subida (ej. "25/06/2026 a las 14:32")
  - Estado del documento: **cargado** (FIL-S03)
  - ID único de documento generado (ej. `DOC-2026-00487`)
- Mensaje informativo en tono neutro: "Pendiente de revisión por Técnico PRL o Admin CAE. La revisión puede tardar según la carga de trabajo del equipo."
- Enlace al histórico de versiones del documento

---

## Acciones disponibles

| Acción (CTA)           | Destino                                  | Condición                          |
|------------------------|------------------------------------------|------------------------------------|
| [Ver mis documentos]   | → lista de documentos del proveedor      | Siempre activo                     |
| [Subir otro documento] | → V-FIL-P01-ok                           | Siempre activo                     |
| [Ver histórico]        | → V-OUT-O07-ok                           | Siempre activo                     |
| [Descargar archivo]    | Descarga directa del archivo cargado     | Solo disponible para el usuario que subió el documento |

---

## Reglas de comportamiento

- El documento se encuentra en estado FIL-S03 (cargado); **NO está aprobado** en este momento.
- El botón de descarga del archivo está disponible únicamente para el usuario que realizó la carga.
- No se muestra ningún semáforo de aprobación ni fecha de vigencia hasta que el documento pase a FIL-S04.
- Si el tipo documental tiene `autoAprobado=true` en CAT-D01, este estado es transitorio y la vista redirige automáticamente a V-FIL-S04-ok (ver V-FIL-S03-omit.md para ese flujo).
- El mensaje de revisión no incluye estimación de tiempo; únicamente comunica la dependencia de la carga de trabajo del equipo.
- El ID de documento generado (DOC-XXXX-XXXXX) es inmutable y aparece en el histórico de versiones.

---

## Navegación

```
V-FIL-P01-ok → [Carga exitosa] → V-FIL-S03-ok → [Ver mis documentos] → lista documentos
                                                → [Subir otro documento] → V-FIL-P01-ok
                                                → [Ver histórico] → V-OUT-O07-ok
                                                → (revisión por PRL/Admin) → V-FIL-G03-ok
```
