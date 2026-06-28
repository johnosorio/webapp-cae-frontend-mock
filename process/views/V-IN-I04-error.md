# V-IN-I04-error · Error al iniciar carga masiva — proveedor no encontrado (HTTP 404)

| Campo             | Valor                                                                               |
|-------------------|-------------------------------------------------------------------------------------|
| ID Vista          | V-IN-I04-error                                                                     |
| Proceso origen    | P-10 · Carga masiva de documentos                                                  |
| Nodo              | IN-I04                                                                              |
| Flujo             | :error                                                                              |
| Actor             | ACT-A01 · Técnico PRL                                                              |
| Pantalla anterior | V-IN-I04-ok (antes de iniciar el batch) · Solicitud batch fallida antes de lanzar |
| Pantalla siguiente| Búsqueda de proveedor válido · V-IN-I04-ok (tras corregir el proveedor)           |

---

## Qué muestra

- Banner rojo con título: "Error al iniciar la carga masiva"
- Descripción del error: "El proveedor indicado no existe en el sistema CAE."
- ID del proveedor solicitado (tal como fue enviado en la petición)
- Código HTTP: `404`
- Aviso destacado: "Ningún documento del batch fue iniciado."
- Sugerencia de acción: "Busque el proveedor correcto en el listado de proveedores activos y vuelva a lanzar la carga masiva."
- No se muestra ninguna lista de ítems del batch ni barra de progreso

---

## Acciones disponibles

| Acción (CTA)                                  | Destino                                          | Condición         |
|-----------------------------------------------|--------------------------------------------------|-------------------|
| [Buscar proveedor]                            | → Lista de proveedores activos                  | Siempre disponible |
| [Reintentar con proveedor correcto]           | → V-IN-I04-ok con proveedor corregido           | Siempre disponible |
| [Cancelar]                                    | → Dashboard                                     | Siempre disponible |

---

## Reglas de comportamiento

- Este flujo se activa cuando el proveedor indicado en la solicitud batch no existe en el sistema (ID no encontrado en la entidad proveedor).
- El batch NO se crea en ninguno de sus ítems: `GET /documentos/batch` (o el endpoint equivalente de inicio del batch) no se inicia.
- FIL-P01 no se ejecuta para ningún ítem del batch.
- Ningún registro se crea en FIL-D01 para ningún documento del batch.
- El error se muestra antes de cualquier procesamiento individual; el sistema falla rápido (fail-fast) en la validación del proveedor.
- El ID del proveedor solicitado se muestra en pantalla para facilitar el diagnóstico sin necesidad de consultar los logs.
- El ProblemDetail expuesto corresponde al estándar del dominio: tipo `https://cae.ontime.es/errors/proveedor-no-encontrado`, status `404`.

---

## Navegación

```
ACT-03:solicitud-batch → IN-I04 → proveedor-no-existe → V-IN-I04-error
V-IN-I04-error → [Buscar proveedor] → lista-proveedores:activos
V-IN-I04-error → [Reintentar con proveedor correcto] → V-IN-I04-ok
V-IN-I04-error → [Cancelar] → dashboard:ok
```
