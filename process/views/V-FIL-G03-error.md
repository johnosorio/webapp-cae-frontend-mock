# V-FIL-G03-error · Error al rechazar — motivo no proporcionado (HTTP 400)

| Campo             | Valor                                                        |
|-------------------|--------------------------------------------------------------|
| ID Vista          | V-FIL-G03-error                                             |
| Proceso origen    | P-04 · Aprobación / Rechazo de documento                    |
| Nodo              | FIL-G03                                                     |
| Flujo             | :error (rechazo sin motivo → HTTP 400)                      |
| Actor             | ACT-A01 · Técnico PRL / ACT-A02 · Admin CAE                 |
| Pantalla anterior | V-FIL-G03-ok (intento de rechazar sin rellenar el motivo)   |
| Pantalla siguiente| → V-FIL-G03-ok (volver al documento con campo resaltado)    |

---

## Qué muestra

- **Error inline** en el campo "Motivo de rechazo": mensaje "El motivo de rechazo es obligatorio".
- **Campo motivo resaltado en rojo** con borde de validación.
- **Código HTTP 400** — Bad Request visible en el detalle técnico (si el rol es Admin).
- **ProblemDetail** con tipo `https://cae.ontime.es/errors/motivo-requerido`.
- **Estado del documento sin cambio**: el documento permanece en FIL-S03 (cargado — pendiente de revisión).
- **Mensaje de ayuda**: "El motivo es obligatorio al rechazar un documento. Debe tener al menos 10 caracteres."

---

## Acciones disponibles

| Acción (CTA)            | Destino                                        | Condición      |
|-------------------------|------------------------------------------------|----------------|
| [Volver al documento]   | → V-FIL-G03-ok (campo motivo resaltado)        | Siempre activo |
| [Cancelar acción]       | → V-FIL-G03-ok (formulario limpio)             | Siempre activo |

---

## Reglas de comportamiento

- **FIL-D03 NO registra** ningún evento de auditoría; el rechazo no se ejecutó.
- **Estado del documento NO cambia**; permanece en FIL-S03.
- Al volver al formulario con [Volver al documento], el campo "Motivo de rechazo" queda resaltado en rojo con el foco automático.
- El campo motivo debe tener un **mínimo de 10 caracteres** para superar la validación del servidor.
- El ProblemDetail incluye: `{"type":"https://cae.ontime.es/errors/motivo-requerido","title":"Motivo requerido","status":400,"detail":"El campo motivo es obligatorio para la acción rechazar"}`.

---

## Navegación

```
V-FIL-G03-ok
  → [Rechazar] (sin motivo)
    → POST /documentos/{id}/revision {accion:"rechazar", motivo:""}
      → HTTP 400 ProblemDetail
        → V-FIL-G03-error
          → [Volver al documento]  → V-FIL-G03-ok (motivo resaltado)
          → [Cancelar acción]      → V-FIL-G03-ok (limpio)
```
