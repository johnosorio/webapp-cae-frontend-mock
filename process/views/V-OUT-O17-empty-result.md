# V-OUT-O17-empty-result · Matriz normativa — sin resultados para los filtros aplicados

| Campo             | Valor                                                        |
|-------------------|--------------------------------------------------------------|
| ID Vista          | V-OUT-O17-empty-result                                      |
| Proceso origen    | P-14 · Consulta de la matriz normativa CAT-D04              |
| Nodo              | OUT-O17                                                     |
| Flujo             | :empty-result                                               |
| Actor             | ACT-A01 · Técnico PRL / ACT-A02 · Admin CAE                 |
| Pantalla anterior | V-OUT-O17-filter-scenario / V-OUT-O17-filter-subject        |
| Pantalla siguiente| V-OUT-O17-matrix (al limpiar filtros)                       |

---

## Qué muestra

- **Estado vacío** con ilustración informativa.
- **Mensaje**: "No se encontraron requisitos normativos para esta combinación de filtros."
- **Filtros activos** visibles: escenario seleccionado y/o tipo de sujeto seleccionado.
- **Sugerencia de acción**: "Prueba a ampliar los criterios de búsqueda o limpia los filtros para ver la matriz completa."
- **Botón prominente**: [Ver matriz completa].

---

## Acciones disponibles

| Acción (CTA)           | Destino                 | Condición      |
|------------------------|-------------------------|----------------|
| [Ver matriz completa]  | → V-OUT-O17-matrix      | Siempre activo |
| [Limpiar filtros]      | → V-OUT-O17-matrix      | Siempre activo |

---

## Reglas de comportamiento

- Este estado aparece cuando la combinación escenario + sujeto no tiene tipos documentales definidos en CAT-D04.
- Puede ocurrir si se selecciona un tipo de sujeto que no aplica al escenario de construcción (ej.: SC-P01 + Coordinador de seguridad en un proyecto sin coordinador).
- No indica error del sistema; es un resultado válido (la normativa no requiere documentos para esa combinación específica).

---

## Navegación

```
V-OUT-O17-filter-scenario o V-OUT-O17-filter-subject
  → (combinación sin resultados) → V-OUT-O17-empty-result

V-OUT-O17-empty-result → [Ver matriz completa] → V-OUT-O17-matrix
V-OUT-O17-empty-result → [Limpiar filtros]     → V-OUT-O17-matrix
```
