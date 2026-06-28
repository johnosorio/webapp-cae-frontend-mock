# V-FIL-P01-ok · Formulario de carga de documento

| Campo             | Valor                                                                    |
|-------------------|--------------------------------------------------------------------------|
| ID Vista          | V-FIL-P01-ok                                                             |
| Proceso origen    | P-03 · Carga de documento por PRL                                        |
| Nodo              | FIL-P01                                                                  |
| Flujo             | :ok                                                                      |
| Actor             | ACT-A01 · Técnico PRL                                                    |
| Pantalla anterior | Dashboard principal o lista de documentos del proveedor                  |
| Pantalla siguiente| V-FIL-S03-ok (éxito) · V-FIL-G01-ERR (metadatos inválidos) · V-FIL-P02-ERR (validación fallida) · V-FIL-P02-WARN (posible duplicado) |

---

## Qué muestra

- **Área drag & drop** con texto "Arrastra tu archivo aquí o haz clic para seleccionar" y ícono de nube con flecha.
- **Indicador de tamaño máximo** visible debajo del área: "Tamaño máximo: 20 MB. Formatos permitidos: PDF, DOCX, JPG, PNG."
- **Nombre del archivo seleccionado** (aparece tras selección): nombre, extensión y tamaño en KB/MB, con opción de eliminar (×).
- **Campo: Proveedor** — selector desplegable, obligatorio. Cargado desde GET /proveedores. Muestra nombre comercial + NIF.
- **Campo: Tipo de documento** — selector desplegable, obligatorio. Cargado desde GET /tipos-documento, filtrado por tipos activos en CAT-D01. Muestra código + descripción.
- **Campo: Sujeto documental** — selector con 7 opciones (v3.1): `proveedor`, `contrato`, `trabajador`, `trabajadorAutónomo`, `vehículo`, `centroTrabajo`, `eventoCoordinacion`. Obligatorio.
- **Campo condicional: ID de sujeto específico** — aparece cuando el tipo de sujeto seleccionado requiere identificador adicional:
  - `trabajadorAutónomo` → campo texto "trabajadorAutonomoId" (obligatorio).
  - `centroTrabajo` → campo texto "centroTrabajoId" (obligatorio).
  - `eventoCoordinacion` → campo texto "eventoCoordinacionId" (obligatorio).
  - Para `proveedor`, `contrato`, `trabajador`, `vehículo` el campo no aparece.
- **Campo: Fecha inicio vigencia** — selector de fecha, obligatorio. Formato dd/mm/aaaa.
- **Campo: Fecha fin vigencia** — selector de fecha, opcional (si aplica al tipo de documento). Formato dd/mm/aaaa.
- **Botón [Subir documento]** — deshabilitado (color gris) hasta que el formulario esté completo y válido. Al completar, cambia a color primario.
- **Botón [Cancelar]** — siempre habilitado, regresa al Dashboard sin guardar nada.
- **Barra de progreso de carga** — oculta hasta que el usuario pulsa [Subir documento]. Muestra porcentaje de subida durante la transferencia.

---

## Acciones disponibles

| Acción (CTA)           | Destino                          | Condición                                                              |
|------------------------|----------------------------------|------------------------------------------------------------------------|
| [Subir documento]      | → envío POST /documentos         | Activo solo cuando: archivo seleccionado + todos los campos obligatorios completados + fechas coherentes |
| [Cancelar]             | → Dashboard                      | Siempre activo                                                         |
| [× eliminar archivo]   | → área drag&drop vacía           | Solo cuando hay un archivo seleccionado                                |

---

## Reglas de comportamiento

- **Botón deshabilitado** si alguno de estos requisitos no se cumple: (1) archivo seleccionado, (2) proveedor seleccionado, (3) tipo de documento seleccionado, (4) sujeto documental seleccionado, (5) campo de ID específico completado si el sujeto lo requiere, (6) fecha inicio vigencia presente.
- **Campo sujetoId condicional**: si el sujeto seleccionado es `trabajadorAutónomo`, `centroTrabajo` o `eventoCoordinacion`, el campo de ID específico es obligatorio y su ausencia mantiene el botón deshabilitado.
- **Validación de fechas**: fecha fin vigencia ≥ fecha inicio vigencia. Si se viola, se muestra inline: "La fecha de fin debe ser igual o posterior a la fecha de inicio." y el botón permanece deshabilitado.
- **Tipos de documento filtrados**: el desplegable solo muestra tipos con estado `ACTIVO` en CAT-D01. Tipos archivados o desactivados no aparecen.
- **Formato de archivo**: si el usuario selecciona un archivo con extensión no permitida (distinto a PDF, DOCX, JPG, PNG), se muestra inmediatamente en el área drag&drop: "Formato no permitido. Solo se aceptan PDF, DOCX, JPG, PNG." El botón permanece deshabilitado.
- **Tamaño de archivo**: si el archivo supera 20 MB, se muestra en el área: "El archivo supera el tamaño máximo de 20 MB." El botón permanece deshabilitado.
- **Durante la subida**: el botón [Subir documento] se reemplaza por indicador de progreso y queda deshabilitado. El botón [Cancelar] permanece activo.
- **Tras envío exitoso (HTTP 201)**: se redirige a V-FIL-S03-ok.
- **Tras error de metadatos (HTTP 400)**: se redirige a V-FIL-G01-ERR.
- **Tras error de validación (HTTP 422)**: se redirige a V-FIL-P02-ERR, salvo que el código sea `DOCUMENTO_DUPLICADO` con flag `requiereConfirmacion: true`, en cuyo caso se muestra V-FIL-P02-WARN.
- **Tras error de red o archivo corrupto**: se muestra V-FIL-P01-ERR.

---

## Navegación

```
Dashboard → [Nuevo documento] → V-FIL-P01-ok → [Subir documento] → V-FIL-S03-ok
                                                                  ↘ V-FIL-G01-ERR (400)
                                                                  ↘ V-FIL-P02-ERR (422)
                                                                  ↘ V-FIL-P02-WARN (duplicado)
                                                                  ↘ V-FIL-P01-ERR (error red)
                                              → [Cancelar] → Dashboard
```
