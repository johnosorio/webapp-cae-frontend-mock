# V-OUT-O17-filter-subject · Matriz normativa filtrada por tipo de sujeto

| Campo             | Valor                                                        |
|-------------------|--------------------------------------------------------------|
| ID Vista          | V-OUT-O17-filter-subject                                    |
| Proceso origen    | P-14 · Consulta de la matriz normativa CAT-D04              |
| Nodo              | OUT-O17                                                     |
| Flujo             | :filter-subject                                             |
| Actor             | ACT-A01 · Técnico PRL / ACT-A02 · Admin CAE                 |
| Pantalla anterior | V-OUT-O17-matrix                                            |
| Pantalla siguiente| V-OUT-O17-matrix (al limpiar filtro) / V-OUT-O17-empty-result (sin resultados) |

---

## Qué muestra

- **Chip de filtro activo**: badge con el nombre del tipo de sujeto seleccionado (ej.: "Coordinador de seguridad y salud").
- **Vista enfocada**: la columna del sujeto seleccionado aparece ampliada y resaltada en la tabla.
- **Lista de documentos que aplican** a ese sujeto, con columna de obligatoriedad:
  - OB — Obligatorio
  - OP — Opcional
  - NA — No aplica
- **Número total** de documentos obligatorios y opcionales para ese sujeto.
- Botón para **limpiar filtro** y volver a la matriz completa.

---

## Acciones disponibles

| Acción (CTA)              | Destino                              | Condición      |
|---------------------------|--------------------------------------|----------------|
| [Limpiar filtro]          | → V-OUT-O17-matrix                   | Siempre activo |
| [Filtrar por escenario]   | → V-OUT-O17-filter-scenario          | Siempre activo |
| [Actualizar paquete]      | → V-CAT-D04-update                   | Solo Admin CAE |
| [Descargar vista filtrada]| → GET /cat/d04/export?sujeto={id}    | Siempre activo |

---

## Reglas de comportamiento

- El filtro por sujeto es exclusivo de CAT-D04 (paquete normativo RD 1627/1997 para construcción).
- Los tipos de sujeto disponibles son: Empresario titular, Empresario principal, Coordinador de seguridad, Contratista, Subcontratista, Trabajador autónomo.
- Si la combinación sujeto + escenario activo no produce resultados, redirige a V-OUT-O17-empty-result.
- El filtro persiste al navegar entre vistas dentro de la misma sesión.

---

## Navegación

```
V-OUT-O17-matrix
  → (usuario selecciona tipo de sujeto) → V-OUT-O17-filter-subject

V-OUT-O17-filter-subject → [Limpiar filtro]     → V-OUT-O17-matrix
V-OUT-O17-filter-subject → [Sin resultados]     → V-OUT-O17-empty-result
V-OUT-O17-filter-subject → [Filtrar escenario]  → V-OUT-O17-filter-scenario
```
