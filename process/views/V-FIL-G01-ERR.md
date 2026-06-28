# V-FIL-G01-ERR · Validación de formato de archivo — ERROR

| Campo             | Valor                                                                       |
|-------------------|-----------------------------------------------------------------------------|
| ID Vista          | V-FIL-G01-ERR                                                               |
| Proceso origen    | P-03 · Carga de documento PRL                                               |
| Nodo              | FIL-G01                                                                     |
| Flujo             | :ERR                                                                        |
| Actor             | ACT-A02 · Técnico PRL / ACT-A03 · Proveedor (solo datos de negocio)        |
| Pantalla anterior | V-FIL-P01-ok (formulario de selección de archivo)                          |
| Pantalla siguiente| → V-FIL-P01-ok (reintentar con archivo válido)                             |

---

## Qué muestra

- **Banner de error** (rojo) encabezando la pantalla: "El archivo seleccionado no es válido."
- **Detalle del error de validación** según el tipo de fallo detectado en FIL-G01:
  - `FORMAT_NOT_ALLOWED`: "El formato `{extension}` no está permitido. Formatos aceptados: PDF, PNG, JPG, TIFF."
  - `FILE_TOO_LARGE`: "El archivo supera el tamaño máximo permitido ({maxMB} MB). Tamaño actual: {actualMB} MB."
  - `FILE_EMPTY`: "El archivo seleccionado está vacío (0 bytes)."
  - `FILE_CORRUPTED`: "El archivo no puede leerse. Comprueba que no esté dañado."
- **Nombre del archivo rechazado** mostrado en gris bajo el mensaje.
- **Resumen de restricciones** en nota informativa:
  - Formatos permitidos: PDF, PNG, JPG, JPEG, TIFF.
  - Tamaño máximo: `{FIL_MAX_SIZE_MB}` MB (configurable por entorno).
- El formulario de selección de tipo documental y sujeto permanece visible y pre-rellenado para no perder el contexto.

---

## Acciones disponibles

| Acción (CTA)              | Destino              | Condición       |
|---------------------------|----------------------|-----------------|
| [Seleccionar otro archivo] | → V-FIL-P01-ok      | Siempre activo  |
| [Cancelar]                | → vista anterior     | Siempre activo  |

---

## Reglas de comportamiento

- FIL-G01 se ejecuta en cliente (pre-upload) y en servidor (post-upload); si el cliente no detecta el error, el servidor lo devuelve como `400 BAD_REQUEST`.
- El error de formato se evalúa antes del tamaño para evitar lecturas innecesarias de archivos grandes.
- No se guarda ningún registro en la base de datos para archivos rechazados en FIL-G01.
- La selección de tipo documental y sujeto realizada en FIL-P01 se conserva para reintento.

---

## Navegación

```
V-FIL-P01-ok → [Cargar archivo] → FIL-G01
  FIL-G01 falla validación → V-FIL-G01-ERR
  V-FIL-G01-ERR → [Seleccionar otro archivo] → V-FIL-P01-ok (mismos metadatos)
```
