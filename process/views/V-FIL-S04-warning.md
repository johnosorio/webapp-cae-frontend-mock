# V-FIL-S04-warning · Alerta — Documentos próximos a vencer (ventana T-X)

| Campo             | Valor                                                                            |
|-------------------|----------------------------------------------------------------------------------|
| ID Vista          | V-FIL-S04-warning                                                                |
| Proceso origen    | P-05 · Filtrado y alertas de vencimiento documental                              |
| Nodo              | FIL-S04                                                                          |
| Flujo             | :warning                                                                         |
| Actor             | ACT-A01 · Admin CAE · ACT-A03 · Técnico PRL                                     |
| Pantalla anterior | V-OUT-O16-ok (semáforo verde con warnings) · Notificación in-app                 |
| Pantalla siguiente| V-FIL-P01-ok (subir nueva versión anticipada) · V-AL-V01-ok (vista de alertas)  |

---

## Qué muestra

- Banner amarillo de advertencia con encabezado "Documentos próximos a vencer"
- Lista de documentos en ventana T-X, con las siguientes columnas por fila:
  - Nombre del documento
  - Tipo de documento
  - Proveedor (nombre y CIF)
  - Sujeto afectado (trabajador, vehículo, contrato, etc.)
  - Fecha de vencimiento
  - Días restantes hasta el vencimiento
- Nota informativa: "Estos documentos siguen siendo válidos pero vencerán pronto"
- Indicador de semáforo: permanece VERDE aunque existan warnings
- El campo `warnings` de la respuesta del semáforo es la fuente de los documentos listados
- Referencia a la ventana T-X configurada en CAT-D03 (p.ej. "Alertas activadas con X días de antelación")

---

## Acciones disponibles

| Acción (CTA)               | Destino                                        | Condición                                                    |
|----------------------------|------------------------------------------------|--------------------------------------------------------------|
| [Subir nueva versión]      | → V-FIL-P01-ok (precargado con tipo y sujeto) | Siempre visible por cada documento listado                   |
| [Recordarme más tarde]     | → descarta aviso temporalmente (sesión actual) | Visible; no persiste entre sesiones ni cancela la alerta AL  |
| [Ver todos en AL-V01]      | → V-AL-V01-ok (panel de alertas)              | Siempre visible en el pie del banner                         |

---

## Reglas de comportamiento

- Esta vista se activa cuando `cumple=true` pero el campo `warnings` de la respuesta del semáforo no está vacío.
- La ventana T-X (número de días de antelación para alertar) se configura en el catálogo CAT-D03; no es un valor fijo en el frontend.
- El semáforo permanece VERDE: los documentos en warning son válidos y no bloquean el servicio.
- La alerta AL-P01 se genera en paralelo en el backend; la vista no espera su confirmación para mostrarse.
- El botón [Recordarme más tarde] solo descarta el banner en la sesión actual; la alerta AL-P01 sigue activa.
- Al pulsar [Subir nueva versión], V-FIL-P01-ok se precarga con el tipo de documento y el sujeto correspondiente a la fila seleccionada.
- Si varios documentos vencen en la misma fecha, se agrupan visualmente bajo esa fecha pero se listan individualmente.
- Cuando no quedan documentos en ventana T-X, el banner desaparece y la vista regresa a V-OUT-O16-ok sin warnings.

---

## Navegación

```
V-OUT-O16-ok [semáforo verde + warnings] → V-FIL-S04-warning
  → [Subir nueva versión]  → V-FIL-P01-ok (precargado)
  → [Recordarme más tarde] → banner descartado (semáforo verde sin banner)
  → [Ver todos en AL-V01]  → V-AL-V01-ok
```
