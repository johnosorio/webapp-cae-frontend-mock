# V-FIL-P02-ok · Confirmación de documento cargado correctamente

| Campo             | Valor                                                                  |
|-------------------|------------------------------------------------------------------------|
| ID Vista          | V-FIL-P02-ok                                                           |
| Proceso origen    | P-03 · Carga de documento PRL                                          |
| Nodo              | FIL-P02                                                                |
| Flujo             | :ok (happy path — documento cargado y aceptado)                       |
| Actor             | ACT-A01 (Técnico PRL) · ACT-A02 (Admin CAE)                           |
| API               | POST /documentos → HTTP 201 Created                                    |
| Pantalla anterior | V-FIL-P01-ok (formulario de carga con fichero seleccionado)            |
| Pantalla siguiente| → V-FIL-S03-ok (documento en revisión) · → lista de documentos        |

---

## Qué muestra

- **Banner de éxito**: "Documento cargado correctamente" con icono de check verde.
- **Resumen del documento creado**:
  - Nombre del fichero subido.
  - Tipo de documento (CÓD · Nombre del tipo).
  - Proveedor · Contrato · Sujeto aplicable.
  - Estado inicial: **EN REVISIÓN** (badge azul).
  - ID de documento creado (referencia interna).
  - Fecha y hora de carga.
- **Siguiente paso esperado**: "Un técnico PRL revisará el documento en las próximas 48 h. Recibirás una notificación cuando sea aprobado o rechazado."
- **Enlace al documento**: "[Ver documento]" → abre visor o descarga.

---

## Acciones disponibles

| Acción (CTA)             | Destino                          | Condición                        |
|--------------------------|----------------------------------|----------------------------------|
| [Ver documento]          | → visor / descarga del fichero   | Siempre                          |
| [Cargar otro documento]  | → V-FIL-P01-ok (vacío)          | Siempre                          |
| [Ver lista de documentos]| → lista documentos del contrato  | Siempre                          |
| [Ir al contrato]         | → detalle contrato               | Siempre                          |

---

## Reglas de comportamiento

- El estado inicial del documento tras `POST /documentos 201` es siempre **EN REVISIÓN** (FIL-S03).
- La vista no aparece si la respuesta del servidor no es 201; en caso de error, el sistema muestra V-FIL-P02-ERR.
- El ID de documento es el devuelto en el body del 201 (`id` field).
- Si FIL-G04 (OCR) estuviera habilitado (v2+), aquí aparecería el indicador de cola OCR. En v1 (`CAE_OCR_ENABLED=false`) no aplica.
- La notificación "Recibirás una notificación…" es informativa — depende de que NOVA esté conectado en fases futuras.

---

## Navegación

```
V-FIL-P01-ok → [Enviar] → POST /documentos → 201 Created → V-FIL-P02-ok
V-FIL-P02-ok → [Ver lista documentos] → lista contratos/documentos
V-FIL-P02-ok → [Cargar otro] → V-FIL-P01-ok
POST /documentos → 4xx/5xx → V-FIL-P02-ERR
```
