# V-FIL-G03-ok · Cola de revisión — panel de aprobación/rechazo de documento

| Campo             | Valor                                                                 |
|-------------------|-----------------------------------------------------------------------|
| ID Vista          | V-FIL-G03-ok                                                         |
| Proceso origen    | P-04 · Aprobación/Rechazo de documento                               |
| Nodo              | FIL-G03                                                               |
| Flujo             | :ok                                                                   |
| Actor             | ACT-A01 · Técnico PRL / ACT-A02 · Admin CAE                         |
| Pantalla anterior | V-FIL-S03-ok (documento llega a cola de revisión) / lista de documentos pendientes |
| Pantalla siguiente| V-FIL-S04-ok (aprueba) · V-FIL-G03-RECH (rechaza con motivo) · V-FIL-G03-error (rechaza sin motivo) · V-FIL-G03-ocr-block (documento en FIL-S02) |

---

## Qué muestra

- Ficha del documento:
  - Nombre del archivo
  - Tipo de documento
  - Proveedor asociado
  - Sujeto (trabajador o empresa)
  - Versión del documento
  - Fecha y hora de subida
- Preview del archivo (visor embebido) y botón de descarga
- Historial de versiones previas del mismo documento (si existen), con fecha y revisor de cada versión
- Estado actual del documento: `cargado — pendiente de revisión` (FIL-S03)
- Datos del Técnico PRL que subió el documento (nombre, fecha de subida)
- Campo **"Motivo de rechazo"** (área de texto, oculto por defecto, se muestra al pulsar [Rechazar])
- Botón **[Aprobar]**
- Botón **[Rechazar]**

---

## Acciones disponibles

| Acción (CTA)                  | Destino                                          | Condición                                                        |
|-------------------------------|--------------------------------------------------|------------------------------------------------------------------|
| [Aprobar]                     | → POST /documentos/{id}/revision `{"accion":"aprobar"}` → V-FIL-S04-ok | Documento en FIL-S03; usuario con rol `cae-equipo-prl` o `cae-admin` |
| [Rechazar]                    | → muestra campo "Motivo de rechazo"              | Documento en FIL-S03; usuario con rol `cae-equipo-prl` o `cae-admin` |
| [Rechazar con motivo completo]| → POST /documentos/{id}/revision `{"accion":"rechazar","motivo":"..."}` → V-FIL-G03-RECH | Campo motivo con al menos 10 caracteres |
| [Descargar archivo]           | → GET /documentos/{id}/blob (OUT-O05)            | Siempre disponible para usuarios autorizados                     |

---

## Reglas de comportamiento

- Solo usuarios con rol `cae-equipo-prl` o `cae-admin` pueden acceder a esta vista. Cualquier otro rol recibe HTTP 403.
- El botón **[Rechazar con motivo]** permanece deshabilitado mientras el campo motivo esté vacío o tenga menos de 10 caracteres.
- Si el documento está en estado **FIL-S02** (pendiente de validación OCR), los botones [Aprobar] y [Rechazar] se muestran deshabilitados con tooltip: `"Documento pendiente de validación OCR"`. Al intentar la acción de todas formas, la API devuelve HTTP 409 y el frontend redirige a V-FIL-G03-ocr-block.
- El campo "Motivo de rechazo" aparece únicamente tras pulsar [Rechazar]; no es visible en la carga inicial de la vista.
- El historial de versiones previas solo se muestra si existen versiones anteriores del mismo documento (mismo tipo + mismo proveedor + mismo sujeto).
- La llamada de aprobación es: `POST /documentos/{id}/revision` con body `{"accion":"aprobar"}` (OUT-O14).
- La llamada de rechazo es: `POST /documentos/{id}/revision` con body `{"accion":"rechazar","motivo":"<texto>"}` (OUT-O14).
- Si la API devuelve HTTP 400 (motivo ausente o demasiado corto), el frontend redirige a V-FIL-G03-error.
- Si la API devuelve HTTP 409 (FIL-S02 activo), el frontend redirige a V-FIL-G03-ocr-block.

---

## Navegación

```
V-FIL-S03-ok → [accede al panel de revisión] → V-FIL-G03-ok → [Aprobar] → V-FIL-S04-ok
                                                              → [Rechazar con motivo] → V-FIL-G03-RECH
                                                              → [Rechazar sin motivo] → V-FIL-G03-error
                                                              → [Revisar doc en FIL-S02] → V-FIL-G03-ocr-block
```
