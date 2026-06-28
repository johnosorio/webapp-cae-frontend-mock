# V-OUT-O12-retroactive-attempt · Error — intento de cambio retroactivo (HTTP 409)

| Campo             | Valor                                                                                    |
|-------------------|------------------------------------------------------------------------------------------|
| ID Vista          | V-OUT-O12-retroactive-attempt                                                            |
| Proceso origen    | P-08 · Cambio manual de nivel de riesgo de contrato                                     |
| Nodo              | OUT-O12                                                                                  |
| Flujo             | :retroactive-attempt                                                                     |
| Actor             | ACT-A01 · Técnico PRL · ACT-A02 · Admin CAE                                            |
| Pantalla anterior | V-OUT-O12-ok (intento de cambio sobre contrato vigente de forma retroactiva)             |
| Pantalla siguiente| V-RK-D01-ok (sin cambios)                                                               |

---

## Qué muestra

- Código de estado HTTP: **409 Conflict**
- Mensaje de error principal: **"Cambio de nivel de riesgo no permitido — operación retroactiva"**
- Descripción extendida: "El cambio de nivel de riesgo no puede aplicarse retroactivamente a contratos vigentes con documentos ya validados. Solo aplica a nuevos contratos o trabajadores directos sin contrato."
- Datos del contrato afectado: nombre del contrato, proveedor asociado, nivel actual
- Documentos validados existentes: lista compacta de los documentos ya validados que impiden el cambio retroactivo (nombre del documento, fecha de validación)

---

## Acciones disponibles

| Acción (CTA)               | Destino                                      | Condición          |
|----------------------------|----------------------------------------------|--------------------|
| [Entendido]                | → V-RK-D01-ok sin cambios                   | Siempre disponible |
| [Ver política de cambios]  | → documentación (enlace externo)             | Siempre disponible |

---

## Reglas de comportamiento

- **Sin efecto en el sistema**: no se genera ninguna entrada en RK-D05. El contrato permanece con su nivel actual.
- **HTTP 409 Conflict**: este error indica un conflicto de estado del recurso, no un error de validación de formato. El payload era válido pero la operación no es aplicable al estado actual del contrato.
- **Sin formulario editable**: a diferencia de los errores 400 y 422, esta vista no ofrece la posibilidad de corregir y reintentar. La única salida es [Entendido] que devuelve a V-RK-D01-ok.
- **Cambios para contratos futuros**: si el actor necesita cambiar el nivel para contratos futuros, debe gestionarlo a través del Portal de Proveedores (fuera del alcance de esta pantalla).
- **Acceso**: disponible para `cae-equipo-prl` y `cae-admin`.

---

## Navegación

```
V-OUT-O12-ok:[Guardar - HTTP 409] → V-OUT-O12-retroactive-attempt → [Entendido]              → V-RK-D01-ok
                                                                   → [Ver política de cambios] → documentacion-externa
```
