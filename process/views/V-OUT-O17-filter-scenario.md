# V-OUT-O17-filter-scenario · Matriz normativa filtrada por escenario CAE

| Campo             | Valor                                                           |
|-------------------|-----------------------------------------------------------------|
| ID Vista          | V-OUT-O17-filter-scenario                                      |
| Proceso origen    | P-14 · Matriz normativa                                        |
| Nodo              | OUT-O17                                                        |
| Flujo             | :filter-scenario                                               |
| Actor             | ACT-A01 · Técnico PRL / ACT-A02 · Admin CAE                   |
| Pantalla anterior | V-OUT-O17-matrix → [Filtrar por escenario]                    |
| Pantalla siguiente| V-FIL-P01-ok (referencia de tipo documental para subir) · V-OUT-O17-matrix (quitar filtro) |

---

## Qué muestra

- Badge de filtro activo: **"Filtro activo: Escenario {SC-Pxx — nombre del escenario}"** (p.ej. "Filtro activo: SC-P01 — obra con coordinación de actividades")
- Selector de escenario: desplegable con SC-P01 · SC-P02 · SC-P03 · SC-P04 · SC-P05 · SC-P06 · SC-P07, con el escenario actual preseleccionado
- Tabla reducida con solo los tipos documentales aplicables al escenario seleccionado:
  - **Filas**: tipos de documento con flag OB o OP en el escenario (los NA se excluyen de la vista)
  - **Columnas**: 7 sujetos documentales con los flags OB / OP / NA correspondientes al escenario
  - **Celdas**: mismo esquema de color que V-OUT-O17-matrix (verde OB, amarillo OP, gris NA)
- Contador en cabecera: "Mostrando {N} tipos documentales para {SC-Pxx}"
- Metadatos expandibles por tipo de documento (mismos campos que V-OUT-O17-matrix)
- Botón [Ver matriz completa] para quitar el filtro

---

## Acciones disponibles

| Acción (CTA)            | Destino                                                       | Condición                                                 |
|-------------------------|---------------------------------------------------------------|-----------------------------------------------------------|
| [Cambiar escenario]     | → selector desplegable SC-P01..SC-P07 (actualiza en sitio)   | Siempre visible                                           |
| [Ver matriz completa]   | → V-OUT-O17-matrix                                           | Siempre visible                                           |
| [Exportar filtrado]     | → descarga CSV con solo los tipos del escenario seleccionado | Siempre visible                                           |
| [▶ Ver detalle] por fila| → expande metadatos del tipo documental                      | Siempre visible por fila                                  |

---

## Reglas de comportamiento

- Endpoint: `GET /tipos-documento/matriz?escenarioCae={SC-Pxx}` — devuelve solo los tipos aplicables al escenario.
- Si el escenario seleccionado no existe o no tiene tipos documentales aplicables → navegar a V-OUT-O17-empty-result.
- Al cambiar el escenario en el selector, la tabla se actualiza sin navegar a una nueva URL; la URL refleja el parámetro `?escenarioCae={nuevo-escenario}`.
- Los tipos con flag NA en todos los sujetos para el escenario seleccionado se omiten de la tabla (la vista solo muestra los relevantes).
- Acceso restringido: solo roles `cae-admin` y `cae-equipo-prl`; HTTP 403 para otros roles.
- El CSV exportado incluye solo los tipos visibles en la tabla filtrada, con columna "Escenario" añadida.
- El badge de filtro activo es persistente en la cabecera mientras el filtro está aplicado.
- Al hacer clic en una celda OB o OP, se muestra el mismo panel flotante de detalle que en V-OUT-O17-matrix.

---

## Navegación

```
V-OUT-O17-matrix → [Filtrar por escenario] → V-OUT-O17-filter-scenario
V-OUT-O17-filter-scenario → [Cambiar escenario] → V-OUT-O17-filter-scenario (actualizado)
V-OUT-O17-filter-scenario → [Ver matriz completa] → V-OUT-O17-matrix
V-OUT-O17-filter-scenario (sin resultados) → V-OUT-O17-empty-result
```
