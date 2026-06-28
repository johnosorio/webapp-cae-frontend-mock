# V-OUT-O16-error · Semáforo — Proveedor no encontrado (HTTP 404)

| Campo             | Valor                                                                     |
|-------------------|---------------------------------------------------------------------------|
| ID Vista          | V-OUT-O16-error                                                           |
| Proceso origen    | P-05 · Consulta de cumplimiento documental (semáforo)                     |
| Nodo              | OUT-O16                                                                   |
| Flujo             | :error                                                                    |
| Actor             | ACT-A03 · Técnico PRL · ACT-A01 · Admin CAE                              |
| Pantalla anterior | Consulta GET /proveedores/{id}/cumplimiento con ID inválido o inexistente |
| Pantalla siguiente| Lista/búsqueda de proveedores · Dashboard principal                       |

---

## Qué muestra

- Icono de error (rojo) con encabezado "Proveedor no encontrado"
- ID solicitado que generó el error (p.ej. `ID: 99999`)
- Código HTTP: `404 Not Found`
- Campo `type` del ProblemDetail: `https://cae.ontime.es/errors/proveedor-no-encontrado`
- Campo `title` del ProblemDetail: `Proveedor no encontrado`
- Campo `detail` del ProblemDetail con el mensaje literal recibido del servidor
- Sugerencia de acción: "Verifique el ID del proveedor o búsquelo por nombre"
- Variante alternativa cuando el filtro `contratoId` no existe: encabezado "Contrato no encontrado", tipo `https://cae.ontime.es/errors/contrato-no-encontrado`, mismo código 404

---

## Acciones disponibles

| Acción (CTA)         | Destino                          | Condición                         |
|----------------------|----------------------------------|------------------------------------|
| [Buscar proveedor]   | → lista/búsqueda de proveedores  | Siempre visible                    |
| [Volver al dashboard]| → dashboard principal            | Siempre visible                    |

---

## Reglas de comportamiento

- La vista se activa cuando el backend devuelve `HTTP 404` al llamar a `GET /proveedores/{id}/cumplimiento`.
- El error se renderiza a partir del cuerpo ProblemDetail (RFC 7807): `type`, `title`, `status`, `detail`.
- El `type` canónico para proveedor no encontrado es `https://cae.ontime.es/errors/proveedor-no-encontrado`.
- Cuando el error proviene de un `contratoId` inválido en los filtros, el `type` es `https://cae.ontime.es/errors/contrato-no-encontrado` y el mensaje refleja el contrato solicitado.
- No se muestra semáforo parcial ni datos de cumplimiento; la vista de error reemplaza completamente la vista de semáforo.
- No se persiste ningún estado en el frontend; el usuario puede reintentar con otro ID directamente desde el campo de búsqueda.
- Si el usuario no tiene permisos sobre el proveedor, el backend devuelve `403` y se redirige a una vista de acceso denegado distinta (no esta).

---

## Navegación

```
{usuario introduce ID} → GET /proveedores/{id}/cumplimiento [404] → V-OUT-O16-error
  → [Buscar proveedor]   → lista de proveedores
  → [Volver al dashboard]→ dashboard principal
```
