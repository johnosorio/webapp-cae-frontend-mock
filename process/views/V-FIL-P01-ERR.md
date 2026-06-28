# V-FIL-P01-ERR · Error al subir documento (error de red o archivo corrupto)

| Campo             | Valor                                                                    |
|-------------------|--------------------------------------------------------------------------|
| ID Vista          | V-FIL-P01-ERR                                                            |
| Proceso origen    | P-03 · Carga de documento por PRL                                        |
| Nodo              | FIL-P01                                                                  |
| Flujo             | :ERR                                                                     |
| Actor             | ACT-A01 · Técnico PRL                                                    |
| Pantalla anterior | V-FIL-P01-ok (intento de subida fallido por error de red o archivo corrupto) |
| Pantalla siguiente| V-FIL-P01-ok (reintentar con el mismo formulario)                        |

---

## Qué muestra

- **Banner de error rojo** en la parte superior del área de carga con ícono de alerta (triangulo rojo con !): "No se pudo subir el documento."
- **Descripción del error** debajo del banner, con mensaje literal según el tipo de fallo:
  - Error de red o timeout: "Error de red — vuelva a intentarlo."
  - Archivo corrupto o ilegible: "Archivo no válido o corrupto."
  - Timeout extendido (> 30 s sin respuesta): "La solicitud tardó demasiado. Compruebe su conexión e inténtelo de nuevo."
- **Datos del archivo que se intentó subir** (panel informativo gris claro):
  - Nombre del archivo (p.ej. `contrato_empresa_abc_2026.pdf`)
  - Tamaño del archivo (p.ej. `1.4 MB`)
  - Marca de tiempo del intento (p.ej. `25/06/2026 10:42`)
- **Botón [Reintentar]** visible y habilitado, en color primario.
- **Botón [Cancelar]** visible y habilitado, color secundario.
- **Nota informativa** bajo los botones: "Los datos del formulario se han conservado. Solo necesita volver a seleccionar el archivo."

---

## Acciones disponibles

| Acción (CTA)    | Destino            | Condición     |
|-----------------|--------------------|---------------|
| [Reintentar]    | → V-FIL-P01-ok     | Siempre activo |
| [Cancelar]      | → Dashboard        | Siempre activo |

---

## Reglas de comportamiento

- **El archivo no queda guardado en el sistema**: FIL-D01 no registra ningún documento; FIL-D03 no registra evento. La operación fue interrumpida antes de alcanzar el backend o el backend no procesó la carga.
- **FIL-D03 no registra evento**: a diferencia de los errores HTTP 400/422, este fallo ocurre en capa de transporte (red, lectura de archivo) y no produce entrada en el log de eventos de carga.
- **Mensajes de error literales según causa**:
  - `NetworkError` o conexión interrumpida → "Error de red — vuelva a intentarlo."
  - `FileReader` falla al leer el archivo → "Archivo no válido o corrupto."
  - Timeout de la petición HTTP → "La solicitud tardó demasiado. Compruebe su conexión e inténtelo de nuevo."
- **Datos del formulario preservados**: al pulsar [Reintentar], se vuelve a V-FIL-P01-ok con todos los campos del formulario rellenados previamente (proveedor, tipo, sujeto, fechas). El área drag&drop queda vacía para que el usuario vuelva a seleccionar el archivo.
- **El archivo no se preselecciona automáticamente** al reintentar por razones de seguridad del navegador; el usuario debe seleccionarlo de nuevo.
- **Reintentos no están limitados**: el usuario puede intentar la subida tantas veces como necesite.

---

## Navegación

```
V-FIL-P01-ok → [Subir documento] → (error red/corrupto) → V-FIL-P01-ERR
                                                              → [Reintentar] → V-FIL-P01-ok
                                                              → [Cancelar] → Dashboard
```
