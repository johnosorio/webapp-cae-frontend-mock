# V-OUT-O12-ok · Formulario de cambio de nivel de riesgo de contrato

| Campo             | Valor                                                                          |
|-------------------|--------------------------------------------------------------------------------|
| ID Vista          | V-OUT-O12-ok                                                                   |
| Proceso origen    | P-08 · Cambio manual de nivel de riesgo de contrato                           |
| Nodo              | OUT-O12                                                                        |
| Flujo             | :ok                                                                            |
| Actor             | ACT-A01 · Técnico PRL · ACT-A02 · Admin CAE                                  |
| Pantalla anterior | V-RK-D01-ok → [Ajustar nivel de contrato] · Lista de contratos del proveedor  |
| Pantalla siguiente| V-RK-D01-ok (tras guardar exitosamente) · V-RK-D03-inherit-error (si conflicto) |

---

## Qué muestra

- **Datos del contrato**: nombre del contrato, nombre del proveedor asociado
- **Nivel actual de riesgo**: badge visual con el nivel vigente (A / B / C / D), indicando si es heredado del proveedor o asignado directamente al contrato
- **Selector de nuevo nivel**: desplegable con opciones A / B / C / D; el nivel actualmente asignado aparece excluido de la selección
- **Campo motivo** (obligatorio): textbox de texto libre, mínimo 10 caracteres, con contador de caracteres visible; placeholder: "Indica el motivo del cambio de nivel de riesgo"
- **Aviso de impacto** (caja informativa destacada): "Este cambio afecta a los trabajadores directos sin contrato activo — NO retroactivo a contratos vigentes con documentos ya validados"
- **Últimos cambios del histórico RK-D05**: tabla compacta con las últimas 3 entradas (fecha, nivel anterior, nivel nuevo, motivo, usuario)

---

## Acciones disponibles

| Acción (CTA)       | Destino                                        | Condición                                          |
|--------------------|------------------------------------------------|----------------------------------------------------|
| [Guardar cambio]   | → PATCH /niveles-riesgo/asociacion/{id} → V-RK-D01-ok | Activo cuando el formulario es válido      |
| [Cancelar]         | → V-RK-D01-ok sin cambios                     | Siempre disponible                                 |

---

## Reglas de comportamiento

- **Endpoint**: `PATCH /niveles-riesgo/asociacion/{id}` con body `{ nivelRiesgo: "A"|"B"|"C"|"D", motivo: string }`.
- **Nivel igual al actual (HTTP 400)**: si el nivel seleccionado coincide con el nivel vigente del contrato → redirige a V-OUT-O12-same-level con error inline en el selector.
- **Valor inválido (HTTP 422)**: si el payload contiene un valor fuera del catálogo A/B/C/D, o si el campo motivo tiene menos de 10 caracteres → redirige a V-OUT-O12-validation-error con errores inline por campo.
- **Intento retroactivo (HTTP 409)**: si el sistema detecta que el cambio afectaría retroactivamente a contratos vigentes con documentos ya validados → redirige a V-OUT-O12-retroactive-attempt.
- **Registro exitoso**: en caso de éxito, RK-D05 registra el cambio con fecha, usuario, nivel anterior, nivel nuevo y motivo.
- **Botón [Guardar cambio]**: permanece deshabilitado hasta que (a) se haya seleccionado un nivel distinto al actual y (b) el campo motivo tenga al menos 10 caracteres.
- **Acceso**: disponible para `cae-equipo-prl` y `cae-admin`.

---

## Navegación

```
V-RK-D01-ok:[Ajustar nivel] → V-OUT-O12-ok → [Guardar - 200 OK]           → V-RK-D01-ok
                                            → [Guardar - HTTP 400]          → V-OUT-O12-same-level
                                            → [Guardar - HTTP 422]          → V-OUT-O12-validation-error
                                            → [Guardar - HTTP 409]          → V-OUT-O12-retroactive-attempt
                                            → [Cancelar]                    → V-RK-D01-ok
```
