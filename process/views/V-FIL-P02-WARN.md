# V-FIL-P02-WARN · Aviso de anomalías no bloqueantes en el procesamiento del documento

| Campo             | Valor                                                                |
|-------------------|----------------------------------------------------------------------|
| ID Vista          | V-FIL-P02-WARN                                                      |
| Proceso origen    | P-03 · Carga de documento por PRL                                   |
| Nodo              | FIL-P02                                                             |
| Flujo             | :WARN                                                               |
| Actor             | ACT-A01 · Técnico PRL                                               |
| Pantalla anterior | V-FIL-P01-ok                                                        |
| Pantalla siguiente| V-FIL-S03-ok (tipo estándar) o V-FIL-S03-omit (tipo autoAprobado)  |

---

## Qué muestra

- **Banner amarillo** de aviso: "El documento se procesó con advertencias."
- **Lista de advertencias detectadas** (no bloqueantes). Ejemplos:
  - "Fecha de emisión no detectada en el documento — se usará la fecha de subida."
  - "Metadatos de autor ausentes en el archivo."
  - "OCR desactivado — el contenido textual no fue indexado."
  - "Fecha de vencimiento fuera del rango esperado para este tipo de documento."
- **Datos del documento** registrado: nombre, tipo, sujeto, versión generada.
- **Confirmación** de que el documento sí ha sido registrado y continúa el flujo hacia FIL-G02.

---

## Acciones disponibles

| Acción (CTA)           | Destino                           | Condición      |
|------------------------|-----------------------------------|----------------|
| [Continuar]            | → FIL-G02 → (flujo normal)        | Siempre activo |
| [Reemplazar archivo]   | → V-FIL-P01-ok                    | Siempre activo |
| [Ver detalle técnico]  | → Modal con detalle de advertencias | Siempre activo |

---

## Reglas de comportamiento

- Las advertencias son informativas y no bloquean el registro del documento.
- El documento pasa igualmente por FIL-G02 para determinar su flujo hacia autoAprobado o revisión manual.
- `CAE_OCR_ENABLED=false` en v1: el aviso de OCR desactivado siempre estará presente en esta versión — es comportamiento esperado.
- El Técnico PRL puede optar por subir un archivo diferente si las advertencias indican un problema real.

---

## Navegación

```
V-FIL-P01-ok
  → (FIL-P02 detecta anomalías no bloqueantes) → V-FIL-P02-WARN

V-FIL-P02-WARN → [Continuar]         → FIL-G02 → V-FIL-S03-ok / V-FIL-S03-omit
V-FIL-P02-WARN → [Reemplazar]        → V-FIL-P01-ok
```
