# V-OUT-O16-partial · Semáforo de cumplimiento — Filtrado por ámbito

| Campo             | Valor                                                                                  |
|-------------------|----------------------------------------------------------------------------------------|
| ID Vista          | V-OUT-O16-partial                                                                      |
| Proceso origen    | P-05 · Consulta de cumplimiento documental (semáforo)                                  |
| Nodo              | OUT-O16                                                                                |
| Flujo             | :partial                                                                               |
| Actor             | ACT-A03 · Técnico PRL · ACT-A01 · Admin CAE                                           |
| Pantalla anterior | V-OUT-O16-ok o V-OUT-O16-no-cumple → acción de aplicar filtro por ámbito              |
| Pantalla siguiente| V-FIL-P01-ok (subir documento faltante en el ámbito filtrado)                         |

---

## Qué muestra

- Indicador de filtro activo con etiqueta descriptiva (p.ej. "Mostrando cumplimiento para Contrato C1", "Filtrado por Trabajador: Juan García")
- Semáforo verde/rojo aplicado exclusivamente al ámbito filtrado (no al proveedor completo)
- Lista de documentos requeridos solo para el contrato, trabajador, vehículo o sujeto seleccionado:
  - Nombre del documento
  - Tipo de documento
  - Estado (Válido / Caducado / Faltante)
  - Fecha de vencimiento (si aplica)
- Indicación del tipo de sujeto filtrado (uno de los 7 sujetos v3.1: proveedor, contrato, trabajador, vehículo, maquinaria, instalación, subcontrata)
- Botón para quitar el filtro y regresar al semáforo global del proveedor
- Contador de documentos faltantes o caducados dentro del ámbito filtrado

---

## Acciones disponibles

| Acción (CTA)               | Destino                            | Condición                                              |
|----------------------------|------------------------------------|--------------------------------------------------------|
| [Quitar filtro]            | → V-OUT-O16-ok (semáforo global)   | Siempre visible cuando hay filtro activo               |
| [Subir documento faltante] | → V-FIL-P01-ok                     | Visible si hay documentos faltantes en el ámbito       |
| [Cambiar filtro]           | → desplegable de filtros           | Siempre visible; permite cambiar contrato/trabajador   |

---

## Reglas de comportamiento

- El endpoint utilizado es `GET /proveedores/{id}/cumplimiento` con parámetros de query: `contratoId`, `trabajadorId`, `vehiculoId`, y equivalentes para los 7 sujetos v3.1.
- Los filtros son acumulables: se puede filtrar por `contratoId` y `trabajadorId` simultáneamente.
- El resultado `cumple=true/false` refleja exclusivamente el ámbito indicado en los parámetros, no el proveedor completo.
- Si el `contratoId` o `trabajadorId` proporcionado no existe, se redirige a V-OUT-O16-error (HTTP 404).
- El semáforo global del proveedor no cambia al aplicar un filtro; solo cambia la vista presentada.
- Al quitar el filtro, se vuelve al estado previo del semáforo global sin recargar desde cero.
- El campo "Subir documento faltante" en V-FIL-P01-ok viene precargado con el tipo de documento y el sujeto del ámbito filtrado.

---

## Navegación

```
V-OUT-O16-ok/:no-cumple → [Aplicar filtro] → V-OUT-O16-partial
  → [Quitar filtro]            → V-OUT-O16-ok (semáforo global)
  → [Subir documento faltante] → V-FIL-P01-ok (precargado con ámbito)
  → [Cambiar filtro]           → desplegable de selección de ámbito
```
