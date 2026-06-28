# V-FIL-P02-ERR · Error de procesamiento del archivo subido

| Campo             | Valor                                                        |
|-------------------|--------------------------------------------------------------|
| ID Vista          | V-FIL-P02-ERR                                               |
| Proceso origen    | P-03 · Carga de documento por PRL                           |
| Nodo              | FIL-P02                                                     |
| Flujo             | :ERR                                                        |
| Actor             | ACT-A01 · Técnico PRL                                       |
| Pantalla anterior | V-FIL-P01-ok                                                |
| Pantalla siguiente| V-FIL-P01-ok (para reintentar con otro archivo)             |

---

## Qué muestra

- **Banner rojo** de error: "No se pudo procesar el archivo."
- **Causa del error** (una de las siguientes):
  - Formato de archivo no soportado (solo se aceptan: PDF, JPG, PNG, DOCX, XLSX)
  - Archivo corrupto o ilegible
  - Tamaño superior al límite permitido (máx. 20 MB)
  - Archivo protegido con contraseña
- **Nombre del archivo rechazado** con su tamaño.
- **Restricciones del sistema** mostradas como lista informativa: formatos aceptados, tamaño máximo.
- El documento NO ha sido registrado en FIL-D01 ni en FIL-D02.

---

## Acciones disponibles

| Acción (CTA)          | Destino                    | Condición      |
|-----------------------|----------------------------|----------------|
| [Subir otro archivo]  | → V-FIL-P01-ok             | Siempre activo |
| [Volver al inicio]    | → Lista documentos          | Siempre activo |

---

## Reglas de comportamiento

- FIL-P02 intenta extraer metadatos y validar integridad del archivo. Si falla, descarta el archivo y no lo persiste en ningún data store.
- El error es atómico: el proceso se detiene completamente; ningún dato parcial queda almacenado.
- El Técnico PRL puede reintentar con un archivo diferente sin restricciones adicionales.
- FIL-D03 registra el intento fallido con causa técnica y timestamp (para auditoría sin bloquear al usuario).

---

## Navegación

```
V-FIL-P01-ok
  → (FIL-P02 detecta error de procesamiento) → V-FIL-P02-ERR

V-FIL-P02-ERR → [Subir otro archivo] → V-FIL-P01-ok
V-FIL-P02-ERR → [Volver al inicio]   → Lista documentos
```
