# V-OUT-O17-error · Matriz normativa — error al cargar

| Campo             | Valor                                                                  |
|-------------------|------------------------------------------------------------------------|
| ID Vista          | V-OUT-O17-error                                                        |
| Proceso origen    | P-14 · Consulta de matriz normativa de documentos por escenario        |
| Nodo              | OUT-O17                                                                |
| Flujo             | :error                                                                 |
| Actor             | ACT-A01 (Técnico PRL) · ACT-A02 (Admin CAE)                           |
| API               | GET /tipos-documento/matriz → HTTP 500 / 503                           |
| Pantalla anterior | Menú principal · Configuración normativa                               |
| Pantalla siguiente| → reintentar · → soporte                                              |

---

## Qué muestra

- **Banner de error** "No se pudo cargar la matriz normativa" con icono de error y tipo de error.
- **Mensaje de causa** (según código HTTP):
  - 500: "Error interno del servidor. Los catálogos normativos no están disponibles temporalmente."
  - 503: "Servicio no disponible. Inténtalo de nuevo en unos minutos."
  - 504: "Tiempo de espera agotado al consultar los catálogos normativos."
- **Código de error de referencia**: `type: https://cae.ontime.es/errors/matriz-no-disponible` · `status: 503`.
- **Botón reintentar**: "[Reintentar]" — vuelve a ejecutar `GET /tipos-documento/matriz`.
- **Enlace de soporte**: "[Contactar soporte]" — abre formulario de incidencia.
- **El área de tabla** aparece vacía con esqueleto de carga (spinner o placeholder).

---

## Acciones disponibles

| Acción (CTA)        | Destino                       | Condición    |
|---------------------|-------------------------------|--------------|
| [Reintentar]        | → GET /tipos-documento/matriz | Siempre      |
| [Contactar soporte] | → formulario incidencia       | Siempre      |
| [Volver]            | → pantalla anterior           | Siempre      |

---

## Reglas de comportamiento

- Este estado se muestra si `GET /tipos-documento/matriz` devuelve 5xx.
- El sistema no muestra filas parciales; la tabla está completamente vacía en estado de error.
- Los filtros de escenario/sujeto/catálogo están deshabilitados durante el error.
- El botón [Reintentar] hace un nuevo fetch sin recargar la página completa.

---

## Navegación

```
GET /tipos-documento/matriz → error 5xx → V-OUT-O17-error
V-OUT-O17-error → [Reintentar] → GET /tipos-documento/matriz → V-OUT-O17-ok (si OK)
```
