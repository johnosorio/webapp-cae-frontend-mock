# V-FIL-S04-ok · Documento aprobado — estado confirmado

| Campo             | Valor                                                                 |
|-------------------|-----------------------------------------------------------------------|
| ID Vista          | V-FIL-S04-ok                                                         |
| Proceso origen    | P-04 · Gestión de estados documentales                               |
| Nodo              | FIL-S04                                                               |
| Flujo             | :ok                                                                   |
| Actor             | ACT-A01 · Técnico PRL / ACT-A02 · Admin CAE                         |
| Pantalla anterior | V-FIL-G03-ok (tras aprobación manual) · V-FIL-S03-omit (auto-aprobado) |
| Pantalla siguiente| Lista de documentos aprobados · V-OUT-O16-ok (semáforo actualizado) |

---

## Qué muestra

- Banner verde con texto literal: **"Documento aprobado"**
- Ficha completa del documento:
  - Nombre del archivo
  - Tipo de documento
  - Proveedor asociado
  - Sujeto documental (trabajador, vehículo, contrato, etc.)
  - Versión del documento
  - Fecha de aprobación (fecha y hora exactas)
  - Nombre del revisor que aprobó
- Indicador de estado con etiqueta **"aprobado"** en color verde
- Fecha de inicio de vigencia
- Fecha estimada de vencimiento
- Enlace de descarga del archivo aprobado habilitado

---

## Acciones disponibles

| Acción (CTA)        | Destino                                 | Condición                        |
|---------------------|-----------------------------------------|----------------------------------|
| [Descargar]         | → GET /documentos/{id}/blob             | Siempre disponible               |
| [Ver histórico]     | → V-OUT-O07-ok                          | Siempre disponible               |
| [Ir a lista]        | → Lista documentos aprobados            | Siempre disponible               |

---

## Reglas de comportamiento

- FIL-D03 registra entrada de auditoría AUD-D02 con resultado `APROBADO` en el momento de la transición.
- El semáforo OUT-O16 se actualiza para el proveedor y sujeto afectado tras la aprobación; si el sujeto pasa a cumplimiento completo, el semáforo pasa a verde.
- Si la fecha estimada de vencimiento es inferior a los días configurados en `AL-D01` (umbral de alerta anticipada), se muestra un aviso inline con texto: **"Este documento vence próximamente. Asegúrese de aportar una versión renovada antes de la fecha indicada."**
- El botón [Descargar] invoca `GET /documentos/{id}/blob`; si el archivo no está disponible temporalmente, se muestra el mensaje: **"El archivo no está disponible en este momento. Inténtelo de nuevo más tarde."**
- No es posible aprobar de nuevo un documento ya en estado FIL-S04; las acciones de revisión (aprobar/rechazar) no están disponibles en esta vista.
- La fecha de inicio de vigencia corresponde al momento de aprobación salvo que el tipo de documento tenga una fecha de vigencia personalizada definida en el catálogo.

---

## Navegación

```
FIL-G03:ok → [Aprobar] → V-FIL-S04-ok → [Ir a lista] → lista documentos aprobados
FIL-S03:omit → [Auto-aprobado] → V-FIL-S04-ok → [Ver histórico] → V-OUT-O07-ok
V-FIL-S04-ok → [Descargar] → GET /documentos/{id}/blob
V-FIL-S04-ok → [Ir a lista] → semáforo actualizado → V-OUT-O16-ok
```
