# V-OUT-O07-error · Histórico no encontrado — documento inexistente (HTTP 404)

| Campo             | Valor                                                                 |
|-------------------|-----------------------------------------------------------------------|
| ID Vista          | V-OUT-O07-error                                                      |
| Proceso origen    | P-09 · Histórico de versiones de documento                          |
| Nodo              | OUT-O07                                                              |
| Flujo             | :error                                                               |
| Actor             | ACT-A01 · Técnico PRL · ACT-A02 · Admin CAE                        |
| Pantalla anterior | Intento de acceder a GET /documentos/{id}/versiones con ID inválido |
| Pantalla siguiente| Búsqueda de documentos · Lista de documentos del proveedor          |

---

## Qué muestra

- Banner de error rojo con título: "Documento no encontrado"
- ID del documento solicitado: `{id}` (tal como fue enviado en la petición)
- Código HTTP: `404`
- Tipo de error ProblemDetail: `https://cae.ontime.es/errors/documento-no-encontrado`
- Mensaje descriptivo: "El documento con el identificador indicado no existe en el sistema CAE."
- Sugerencia de acción: "Verifique el identificador del documento o búsquelo por proveedor y tipo de documento."
- Ninguna tabla de versiones ni metadatos del documento se muestran

---

## Acciones disponibles

| Acción (CTA)              | Destino                                       | Condición         |
|---------------------------|-----------------------------------------------|-------------------|
| [Buscar documento]        | → Lista / búsqueda de documentos             | Siempre disponible |
| [Volver]                  | → Lista de documentos del proveedor           | Siempre disponible |

---

## Reglas de comportamiento

- Este flujo se activa cuando `GET /documentos/{id}/versiones` devuelve HTTP 404 porque el ID no existe en FIL-D01.
- No se muestra ningún histórico de versiones ni contenido parcial.
- Si el documento existe pero tiene estado FIL-S07 (eliminado lógico), el endpoint devuelve el histórico con normalidad; esta vista de error NO se activa para ese caso — ver V-OUT-O07-with-deleted para ese flujo.
- El ID solicitado se muestra en pantalla para facilitar el diagnóstico sin necesidad de consultar los logs.
- El ProblemDetail expuesto corresponde al estándar de errores del dominio: tipo `https://cae.ontime.es/errors/documento-no-encontrado`, status `404`.

---

## Navegación

```
detalle-documento:id-invalido → GET /documentos/{id}/versiones → 404 → V-OUT-O07-error
V-OUT-O07-error → [Buscar documento] → lista-documentos:busqueda
V-OUT-O07-error → [Volver] → lista-documentos-proveedor:ok
```
