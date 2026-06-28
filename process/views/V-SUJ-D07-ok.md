# V-SUJ-D07-ok · Estado de documentos requeridos para evento de coordinación

| Campo             | Valor                                                                              |
|-------------------|------------------------------------------------------------------------------------|
| ID Vista          | V-SUJ-D07-ok                                                                      |
| Proceso origen    | P-12 · Sujetos nuevos v3.1                                                        |
| Nodo              | SUJ-D07                                                                           |
| Flujo             | :ok                                                                                |
| Actor             | ACT-A01 · Técnico PRL / ACT-A02 · Admin CAE                                      |
| Pantalla anterior | Perfil del proveedor → sección "Sujetos documentales" → eventos de coordinación   |
| Pantalla siguiente| V-FIL-P01-ok (subir documento requerido) · V-OUT-O16-partial (semáforo filtrado por eventoCoordinacionId) · V-AL-V01-ok (alertas del sujeto) |

---

## Qué muestra

- Encabezado: **"Documentos para EVENTO_COORDINACIÓN — {nombre del evento}"**
- Datos del sujeto documental:
  - Nombre del evento de coordinación
  - Tipo de evento
  - Fecha del evento (o rango de fechas)
  - Contrato asociado (número + descripción)
  - Proveedor asociado (nombre + ID)
  - Fecha de alta como sujeto
- Indicador de cumplimiento prominente: **CUMPLE** (verde) / **NO CUMPLE** (rojo)
- Lista de documentos requeridos según CAT-D04 columna `eventoCoordinacion`, ordenada por flag y estado:
  | Tipo de documento | Flag   | Estado actual           | Fecha vencimiento | Acción         |
  |-------------------|--------|-------------------------|-------------------|----------------|
  | {nombre tipo}     | OB / OP | pendiente / cargado / aprobado / vencido | {fecha o —}  | [Subir] / [Ver] |
- Alertas activas para este evento (si existen): listado compacto con tipo de alerta, mensaje y fecha de emisión
- Enlace a semáforo filtrado por `eventoCoordinacionId`

---

## Acciones disponibles

| Acción (CTA)                         | Destino                                                                    | Condición                                              |
|--------------------------------------|----------------------------------------------------------------------------|--------------------------------------------------------|
| [Subir documento faltante → {tipo}] | → V-FIL-P01-ok precargado con `sujeto=eventoCoordinacion&sujetoId={id}`  | Visible cuando el documento está en estado pendiente o vencido |
| [Ver documento]                       | → visor de documento cargado                                               | Visible cuando el documento está en estado cargado o aprobado  |
| [Ver semáforo]                       | → V-OUT-O16-partial con filtro `eventoCoordinacionId={id}`                | Siempre visible                                        |
| [Ver alertas]                        | → V-AL-V01-ok filtrado por este sujeto                                    | Visible cuando hay alertas activas para el sujeto      |

---

## Reglas de comportamiento

- Sujeto nuevo en v3.1; no disponible en versiones anteriores del catálogo.
- La lista de documentos requeridos proviene de **CLC-D01** filtrado por `sujetoDocumental=eventoCoordinacion`.
- El cálculo de cumplimiento se obtiene de **OUT-O16** con filtro `eventoCoordinacionId={id}`.
- **OUT-O01** aplica filtros extendidos v3.1 al listar documentos del sujeto; el parámetro `eventoCoordinacionId` está disponible desde esta versión.
- Documentos con flag **OB** (obligatorio): su ausencia o vencimiento implica estado NO CUMPLE.
- Documentos con flag **OP** (opcional): su ausencia no afecta el indicador de cumplimiento.
- Si no existe ningún tipo documental definido para este sujeto en CAT-D04 → mostrar aviso "No hay tipos documentales configurados para EVENTO_COORDINACIÓN en el catálogo vigente".
- El botón [Subir documento faltante] pasa al flujo V-FIL-P01-ok con los parámetros `sujeto` y `sujetoId` precargados; el usuario no necesita seleccionarlos manualmente.
- Los documentos en estado **vencido** se muestran con etiqueta roja y aparecen en la sección de alertas.
- Si hay alertas activas para el evento, se muestran en un banner compacto encima de la lista de documentos.
- La vista es de solo lectura respecto al perfil del sujeto; la edición de datos del evento se realiza desde la administración de sujetos.
- Si el evento ya ha pasado (fecha < hoy), se muestra un aviso informativo "Evento finalizado" pero la vista sigue siendo accesible para consulta histórica.

---

## Navegación

```
perfil-proveedor:sujetos-documentales → [Ver eventos de coordinación] → V-SUJ-D07-select
V-SUJ-D07-select:ok → [Ver estado documentos] → V-SUJ-D07-ok → [Subir documento faltante] → V-FIL-P01-ok
V-SUJ-D07-ok → [Ver semáforo filtrado] → V-OUT-O16-partial
V-SUJ-D07-ok → [Ver alertas] → V-AL-V01-ok
```
