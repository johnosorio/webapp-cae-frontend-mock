# V-SUJ-D04-ok · Estado de documentos requeridos para trabajador autónomo

| Campo             | Valor                                                                            |
|-------------------|----------------------------------------------------------------------------------|
| ID Vista          | V-SUJ-D04-ok                                                                    |
| Proceso origen    | P-12 · Sujetos nuevos v3.1                                                      |
| Nodo              | SUJ-D04                                                                         |
| Flujo             | :ok                                                                              |
| Actor             | ACT-A01 · Técnico PRL / ACT-A02 · Admin CAE                                    |
| Pantalla anterior | Perfil del proveedor → sección "Sujetos documentales" → trabajadores autónomos  |
| Pantalla siguiente| V-FIL-P01-ok (subir documento requerido) · V-OUT-O16-partial (semáforo filtrado) · V-AL-V01-ok (alertas del sujeto) |

---

## Qué muestra

- Encabezado: **"Documentos para TRABAJADOR_AUTÓNOMO — {nombre del trabajador autónomo}"**
- Datos del sujeto documental:
  - Nombre completo del trabajador autónomo
  - NIF
  - Proveedor asociado (nombre + ID)
  - Fecha de alta como sujeto
- Indicador de cumplimiento prominente: **CUMPLE** (verde) / **NO CUMPLE** (rojo)
- Lista de documentos requeridos según CAT-D04 columna `trabajadorAutonomo`, ordenada por flag y estado:
  | Tipo de documento | Flag   | Estado actual           | Fecha vencimiento | Acción         |
  |-------------------|--------|-------------------------|-------------------|----------------|
  | {nombre tipo}     | OB / OP | pendiente / cargado / aprobado / vencido | {fecha o —}  | [Subir] / [Ver] |
- Alertas activas para este sujeto (si existen): listado compacto con tipo de alerta, mensaje y fecha de emisión
- Enlace a semáforo global filtrado por este sujeto

---

## Acciones disponibles

| Acción (CTA)                         | Destino                                                              | Condición                                              |
|--------------------------------------|----------------------------------------------------------------------|--------------------------------------------------------|
| [Subir documento faltante → {tipo}] | → V-FIL-P01-ok precargado con `sujeto=trabajadorAutonomo&sujetoId={id}` | Visible cuando el documento está en estado pendiente o vencido |
| [Ver documento]                       | → visor de documento cargado                                         | Visible cuando el documento está en estado cargado o aprobado  |
| [Ver semáforo global]                | → V-OUT-O16-ok                                                      | Siempre visible                                        |
| [Ver semáforo filtrado por sujeto]   | → V-OUT-O16-partial con filtro `trabajadorAutonomoId={id}`          | Siempre visible                                        |
| [Ver alertas]                        | → V-AL-V01-ok filtrado por este sujeto                              | Visible cuando hay alertas activas para el sujeto      |

---

## Reglas de comportamiento

- Sujeto nuevo en v3.1; no disponible en versiones anteriores del catálogo.
- La lista de documentos requeridos proviene de **CLC-D01** filtrado por `sujetoDocumental=trabajadorAutonomo`.
- El cálculo de cumplimiento se obtiene de **OUT-O16** con filtro `trabajadorAutonomoId={id}`.
- **OUT-O01** filtra por `sujetoDocumental=trabajadorAutonomo` al listar documentos del sujeto.
- Documentos con flag **OB** (obligatorio): su ausencia o vencimiento implica estado NO CUMPLE.
- Documentos con flag **OP** (opcional): su ausencia no afecta el indicador de cumplimiento.
- Si no existe ningún tipo documental definido para este sujeto en CAT-D04 → mostrar aviso "No hay tipos documentales configurados para TRABAJADOR_AUTÓNOMO en el catálogo vigente".
- El botón [Subir documento faltante] pasa al flujo V-FIL-P01-ok con los parámetros `sujeto` y `sujetoId` precargados; el usuario no necesita seleccionarlos manualmente.
- Los documentos en estado **vencido** se muestran con etiqueta roja y aparecen en la sección de alertas.
- Si hay alertas activas para el sujeto, se muestran en un banner compacto encima de la lista de documentos.
- La vista es de solo lectura respecto al perfil del sujeto; la edición de datos del sujeto se realiza desde la pantalla de administración de sujetos.

---

## Navegación

```
perfil-proveedor:sujetos-documentales → [Ver trabajadores autónomos] → V-SUJ-D04-select
V-SUJ-D04-select:ok → [Ver estado documentos] → V-SUJ-D04-ok → [Subir documento faltante] → V-FIL-P01-ok
V-SUJ-D04-ok → [Ver semáforo global] → V-OUT-O16-ok
V-SUJ-D04-ok → [Ver semáforo filtrado] → V-OUT-O16-partial
V-SUJ-D04-ok → [Ver alertas] → V-AL-V01-ok
```
