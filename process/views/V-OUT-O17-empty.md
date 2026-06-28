# V-OUT-O17-empty · Matriz normativa — sin resultados para los filtros activos

| Campo             | Valor                                                                  |
|-------------------|------------------------------------------------------------------------|
| ID Vista          | V-OUT-O17-empty                                                        |
| Proceso origen    | P-14 · Consulta de matriz normativa de documentos por escenario        |
| Nodo              | OUT-O17                                                                |
| Flujo             | :empty (filtros sin resultados)                                        |
| Actor             | ACT-A01 (Técnico PRL) · ACT-A02 (Admin CAE)                           |
| API               | GET /tipos-documento/matriz → HTTP 200 con array vacío                 |
| Pantalla anterior | V-OUT-O17-ok con filtros aplicados                                     |
| Pantalla siguiente| → limpiar filtros → V-OUT-O17-ok                                      |

---

## Qué muestra

- **Tabla vacía** con cabecera visible pero sin filas.
- **Mensaje inline** en el área de tabla: "No hay tipos de documento que cumplan los filtros seleccionados."
- **Sugerencia de acción**: "Prueba a ampliar la selección de escenario o sujeto, o quita el filtro 'Solo obligatorios'."
- **Filtros activos** siguen visibles y editables (pill badges con × para eliminar cada filtro).
- **Botón [Limpiar filtros]**: restablece todos los filtros a "Todos".
- **Contador de resultados**: "0 tipos de documento".

---

## Acciones disponibles

| Acción (CTA)      | Destino                        | Condición   |
|-------------------|--------------------------------|-------------|
| [Limpiar filtros] | → tabla completa sin filtros   | Siempre     |
| [× filtro]        | → elimina el filtro concreto   | Por filtro  |
| [Volver]          | → pantalla anterior            | Siempre     |

---

## Reglas de comportamiento

- Este estado se muestra cuando `GET /tipos-documento/matriz` con los filtros activos devuelve un array vacío.
- Es un estado 200 OK del servidor — no es un error.
- Los filtros "Solo obligatorios" + sujetos muy específicos son la combinación más frecuente que produce este resultado.
- Los nuevos sujetos v3.1 (TRABAJADOR_AUTÓNOMO, CENTRO_DE_TRABAJO, EVENTO_COORDINACIÓN) tienen menos tipos de documento obligatorios.

---

## Navegación

```
V-OUT-O17-ok → [aplicar filtros] → array vacío → V-OUT-O17-empty
V-OUT-O17-empty → [Limpiar filtros] → V-OUT-O17-ok
```
