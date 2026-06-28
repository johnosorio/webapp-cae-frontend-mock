# V-SCEN-error · Error de validación al seleccionar escenario normativo

> ⚠ **Pendiente confirmación cliente** — No implementar hasta validación del flujo P-11 con el cliente.

| Campo             | Valor                                                              |
|-------------------|-------------------------------------------------------------------|
| ID Vista          | V-SCEN-error                                                      |
| Proceso origen    | P-11 · Asignación de escenario CAE a un contrato                 |
| Nodo              | SCEN                                                              |
| Flujo             | :error                                                            |
| Actor             | ACT-A02 · Admin CAE                                               |
| Pantalla anterior | Selector de escenario normativo (subgrafo SCEN)                  |
| Pantalla siguiente| Selector de escenario normativo (para corregir)                  |

---

## Qué muestra

- **Banner rojo** de error: "El escenario seleccionado no es compatible con este contrato."
- **Escenario intentado**: código y descripción del escenario rechazado.
- **Causa de la incompatibilidad** (una de las siguientes):
  - "SC-P01/SC-P02 requiere que el contrato esté marcado como obra de construcción (RD 1627/1997)."
  - "El escenario seleccionado no está activo en el catálogo."
  - "Los datos del contrato son insuficientes para aplicar este escenario."
- **Datos del contrato** que bloquean la selección (ej.: tipo de actividad, marcador de obra ausente).
- **Escenarios compatibles** disponibles para este contrato (lista de sugerencias).

---

## Acciones disponibles

| Acción (CTA)                 | Destino                              | Condición      |
|------------------------------|--------------------------------------|----------------|
| [Seleccionar otro escenario] | → Selector SCEN (mismo contrato)    | Siempre activo |
| [Editar datos del contrato]  | → Formulario edición contrato        | Solo Admin CAE |
| [Cancelar]                   | → Vista detalle contrato             | Siempre activo |

---

## Reglas de comportamiento

- La validación ocurre en SCEN antes de pasar a CLC-P04; si falla, CLC-P04 no se modifica.
- SC-P01/SC-P02 solo son asignables a contratos con marcador `tipoObra = CONSTRUCCION_RD_1627`.
- El sistema sugiere automáticamente los escenarios compatibles basándose en los datos del contrato.
- El Admin CAE puede corregir los datos del contrato y reintentar la asignación.

---

## Navegación

```
Selector SCEN
  → (escenario incompatible) → V-SCEN-error

V-SCEN-error → [Seleccionar otro]    → Selector SCEN
V-SCEN-error → [Editar contrato]     → Formulario edición
V-SCEN-error → [Cancelar]            → Vista detalle contrato
```
