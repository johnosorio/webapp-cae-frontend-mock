# V-FIL-G03-ocr-block · Revisión bloqueada — documento pendiente de OCR (HTTP 409)

| Campo             | Valor                                                                          |
|-------------------|--------------------------------------------------------------------------------|
| ID Vista          | V-FIL-G03-ocr-block                                                           |
| Proceso origen    | P-04 · Aprobación / Rechazo de documento (delta v3.1)                         |
| Nodo              | FIL-G03                                                                       |
| Flujo             | :ocr_block (intento revisión sobre FIL-S02 → HTTP 409)                        |
| Actor             | ACT-A01 · Técnico PRL / ACT-A02 · Admin CAE                                   |
| Pantalla anterior | V-FIL-G03-ok (intento de aprobar o rechazar un documento en estado FIL-S02)   |
| Pantalla siguiente| → lista de documentos pendientes (esperar finalización del OCR)               |

---

## Qué muestra

- **Alerta naranja** con título "No se puede revisar este documento".
- **Mensaje explicativo**: "El documento está pendiente de validación OCR. La revisión estará disponible una vez completado el proceso OCR automático."
- **Estado actual del documento**: "pendiente (OCR en proceso)" — FIL-S02.
- **ID del documento** afectado.
- **Código HTTP 409** — Conflict.
- **Nota de versión**: "Esta situación solo ocurre cuando `CAE_OCR_ENABLED=true`. En v1 el OCR está desactivado (`CAE_OCR_ENABLED=false`) y este estado no debería alcanzarse."
- Indicador de que los botones Aprobar y Rechazar están **deshabilitados** para este documento mientras esté en FIL-S02.

---

## Acciones disponibles

| Acción (CTA)              | Destino                              | Condición      |
|---------------------------|--------------------------------------|----------------|
| [Volver a la lista]       | → lista documentos pendientes        | Siempre activo |
| [Actualizar estado]       | → recarga estado del documento       | Siempre activo |

---

## Reglas de comportamiento

- **HTTP 409 Conflict** — el servidor rechaza la operación mientras el documento esté en FIL-S02.
- **FIL-S02 NO cambia de estado**; el documento permanece pendiente de OCR.
- **FIL-D03 NO registra** evento de revisión, ya que la acción fue rechazada.
- El endpoint `POST /documentos/{id}/revision` devuelve HTTP 409 para cualquier acción (`aprobar` o `rechazar`) mientras el documento esté en FIL-S02.
- Aplica a ambos actores (ACT-A01 y ACT-A02): ninguno puede revisar un documento en FIL-S02.
- **Solo relevante cuando `CAE_OCR_ENABLED=true`** (v3.1 delta); en v1 con OCR desactivado, esta vista no debería aparecer.

---

## Navegación

```
V-FIL-G03-ok (documento en FIL-S02)
  → [Aprobar] o [Rechazar]
    → POST /documentos/{id}/revision
      → HTTP 409 Conflict
        → V-FIL-G03-ocr-block
          → [Volver a la lista]   → lista documentos pendientes
          → [Actualizar estado]   → recarga (si OCR ha terminado → FIL-S03 → V-FIL-G03-ok)
```
