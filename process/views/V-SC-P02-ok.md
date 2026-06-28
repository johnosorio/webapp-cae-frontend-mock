# V-SC-P02-ok · Asignación escenario SC-P02 — CONSTRUCCION_RD_1627_SIN_PROYECTO

> ⚠ **Pendiente confirmación cliente** — no implementar hasta validación (P-11)

| Campo             | Valor                                                                          |
|-------------------|--------------------------------------------------------------------------------|
| ID Vista          | V-SC-P02-ok                                                                    |
| Proceso origen    | P-11 · Asignación escenario CAE                                                |
| Nodo              | SC-P02                                                                         |
| Flujo             | :ok                                                                            |
| Actor             | ACT-A02 · Admin CAE                                                            |
| Pantalla anterior | Lista de contratos → selección de escenario; o V-CLC-P04-warning (confirmó sobreescritura) |
| Pantalla siguiente| CLC-D01 actualizado → V-OUT-O16-ok (semáforo de cumplimiento actualizado)      |

---

## Qué muestra

- Título: "Asignar escenario CAE al contrato"
- **Contrato afectado**: código de contrato, razón social del proveedor, fecha de inicio.
- **Escenario seleccionado**: `CONSTRUCCION_RD_1627_SIN_PROYECTO (SC-P02)`.
- **Descripción normativa**: "Obra de construcción sin proyecto. Aplica RD 1627/1997 — obra de menor envergadura que no requiere proyecto de ejecución pero sí coordinación de seguridad y salud."
- **Diferencia con SC-P01 destacada**: banner informativo "Este escenario aplica RD 1627/1997 sin proyecto. El set documental es menor que SC-P01: no se exige plan de seguridad firmado por proyectista ni documentación de proyecto."
- **Indicador CAT-D04 activo**: banner "Se aplicará el catálogo CAT-D04 (RD 1627). Los documentos variarán según el sujeto: Obligatorio (OB), Opcional (OP) o No aplica (NA)."
- **Impacto en CLC-D01**: tabla con documentos que cambiarán, columnas: Documento, Estado actual, Estado tras asignación.
- **Panel de confirmación**: "Esta acción actualizará la lista de documentos requeridos (CLC-D01). ¿Desea continuar?"
- Botones: `[Confirmar asignación]` y `[Cancelar]`.

---

## Acciones disponibles

| Acción (CTA)          | Destino                                        | Condición                                          |
|-----------------------|------------------------------------------------|----------------------------------------------------|
| [Confirmar asignación]| → CLC-P04 resuelto → CLC-D01 actualizado → V-OUT-O16-ok | Siempre activo cuando se muestra esta vista |
| [Cancelar]            | → Lista de contratos sin cambios               | Siempre activo                                     |

---

## Reglas de comportamiento

- **⚠ NO implementar hasta validación por parte del cliente (P-11).**
- SC-P02 aplica RD 1627/1997 para obras sin proyecto; el set documental es un subconjunto de SC-P01 (menos documentos obligatorios).
- CAT-D04 se consulta igual que en SC-P01 pero la resolución de flags OB/OP/NA produce un listado más reducido.
- CLC-D01 se recalcula íntegramente al confirmar.
- Si algún documento previamente aprobado queda afectado, se muestra V-CLC-D01-warning antes de ejecutar la actualización.
- Si el contrato ya tenía escenario asignado, el flujo llega desde V-CLC-P04-warning.
- Mensaje de error si CLC-G01 detecta ausencia de fecha de inicio: "El contrato no tiene fecha de inicio registrada. Defina la fecha antes de asignar el escenario." → acción bloqueada.
- Tras confirmación, se recalcula el semáforo de cumplimiento (V-OUT-O16-ok).

---

## Navegación

```
lista-contratos:seleccionar-escenario → [Seleccionar SC-P02] → V-SC-P02-ok → [Confirmar asignación] → CLC-D01:actualizado → V-OUT-O16-ok
V-CLC-P04-warning:confirmar          → V-SC-P02-ok          → [Cancelar]                           → lista-contratos:sin-cambios
```
