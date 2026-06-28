# V-SC-P01-ok · Asignación escenario SC-P01 — CONSTRUCCION_RD_1627_CON_PROYECTO

> ⚠ **Pendiente confirmación cliente** — no implementar hasta validación (P-11)

| Campo             | Valor                                                                          |
|-------------------|--------------------------------------------------------------------------------|
| ID Vista          | V-SC-P01-ok                                                                    |
| Proceso origen    | P-11 · Asignación escenario CAE                                                |
| Nodo              | SC-P01                                                                         |
| Flujo             | :ok                                                                            |
| Actor             | ACT-A02 · Admin CAE                                                            |
| Pantalla anterior | Lista de contratos → selección de escenario; o V-CLC-P04-warning (confirmó sobreescritura de escenario previo) |
| Pantalla siguiente| CLC-D01 actualizado → V-OUT-O16-ok (semáforo de cumplimiento actualizado)      |

---

## Qué muestra

- Título: "Asignar escenario CAE al contrato"
- **Contrato afectado**: código de contrato, razón social del proveedor, fecha de inicio.
- **Escenario seleccionado**: `CONSTRUCCION_RD_1627_CON_PROYECTO (SC-P01)`.
- **Descripción normativa**: "Obra de construcción con proyecto. Aplica RD 1627/1997 — se exige coordinación de seguridad y salud, plan de seguridad y documentación específica de obra."
- **Indicador CAT-D04 activo**: banner informativo "Se aplicará el catálogo CAT-D04 (RD 1627). Los documentos requeridos variarán según el sujeto: Obligatorio (OB), Opcional (OP) o No aplica (NA)."
- **Impacto en CLC-D01**: tabla con la lista de documentos que cambiarán de estado tras confirmar, con columnas: Documento, Estado actual, Estado tras asignación.
- **Panel de confirmación**: mensaje "Esta acción actualizará la lista de documentos requeridos (CLC-D01). ¿Desea continuar?"
- Botones de acción: `[Confirmar asignación]` y `[Cancelar]`.

---

## Acciones disponibles

| Acción (CTA)          | Destino                                        | Condición                                          |
|-----------------------|------------------------------------------------|----------------------------------------------------|
| [Confirmar asignación]| → CLC-P04 resuelto → CLC-D01 actualizado → V-OUT-O16-ok | Siempre activo cuando se muestra esta vista |
| [Cancelar]            | → Lista de contratos sin cambios               | Siempre activo                                     |

---

## Reglas de comportamiento

- **⚠ NO implementar hasta validación por parte del cliente (P-11).**
- SC-P01 solo es válido para contratos que tengan el marcador de obra de construcción con proyecto activo; si no está presente, la asignación se bloquea y se muestra V-SCEN-error.
- Al confirmar, el sistema consulta CAT-D04 para determinar el set documental obligatorio según los sujetos del contrato (flags OB/OP/NA por sujeto).
- CLC-D01 se recalcula íntegramente; los documentos que dejen de aplicar quedan marcados como "No aplica" (no se eliminan del historial).
- Si algún documento previamente aprobado queda afectado por el cambio de escenario, se muestra V-CLC-D01-warning antes de ejecutar la actualización.
- Si el contrato ya tenía un escenario asignado, el flujo llega aquí desde V-CLC-P04-warning (el usuario ya confirmó la sobreescritura).
- Mensaje de error si CLC-G01 detecta ausencia de fecha de inicio en el contrato: "El contrato no tiene fecha de inicio registrada. Defina la fecha antes de asignar el escenario." → acción bloqueada.
- Tras la confirmación, el semáforo de cumplimiento (V-OUT-O16-ok) se recalcula con el nuevo set documental.

---

## Navegación

```
lista-contratos:seleccionar-escenario → [Seleccionar SC-P01] → V-SC-P01-ok → [Confirmar asignación] → CLC-D01:actualizado → V-OUT-O16-ok
V-CLC-P04-warning:confirmar          → V-SC-P01-ok          → [Cancelar]                           → lista-contratos:sin-cambios
```
