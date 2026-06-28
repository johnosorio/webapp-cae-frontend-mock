# V-SC-P03-ok · Asignación escenario SC-P03 — EMPRESARIO_PRINCIPAL

> ⚠ **Pendiente confirmación cliente** — no implementar hasta validación (P-11)

| Campo             | Valor                                                                          |
|-------------------|--------------------------------------------------------------------------------|
| ID Vista          | V-SC-P03-ok                                                                    |
| Proceso origen    | P-11 · Asignación escenario CAE                                                |
| Nodo              | SC-P03                                                                         |
| Flujo             | :ok                                                                            |
| Actor             | ACT-A02 · Admin CAE                                                            |
| Pantalla anterior | Lista de contratos → selección de escenario; o V-CLC-P04-warning (confirmó sobreescritura) |
| Pantalla siguiente| CLC-D01 actualizado (sin CAT-D04) → V-OUT-O16-ok (semáforo actualizado)       |

---

## Qué muestra

- Título: "Asignar escenario CAE al contrato"
- **Contrato afectado**: código de contrato, razón social del proveedor, fecha de inicio.
- **Escenario seleccionado**: `EMPRESARIO_PRINCIPAL (SC-P03)`.
- **Descripción normativa**: "Empresario principal. Aplica RD 171/2004 — lógica CAE general de coordinación de actividades empresariales. Ontime actúa como empresario principal que contrata o subcontrata la realización de obras o servicios en su centro de trabajo."
- **Nota sobre catálogo activo**: banner informativo "CAT-D04 no aplica para este escenario. Se utilizarán los catálogos estándar CAT-D02 y CAT-D03."
- **Indicador SCEN-D01**: "El subgrafo SCEN-D01 no se activa para SC-P03."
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
- SC-P03 aplica RD 171/2004 como régimen general CAE; no activa el flujo especial de RD 1627/1997.
- CAT-D04 **no se consulta** para este escenario; el set documental se resuelve con CAT-D02 y CAT-D03.
- SCEN-D01 no se activa; no se aplican flags específicos de obra de construcción.
- CLC-D01 se recalcula íntegramente al confirmar.
- Si algún documento previamente aprobado queda afectado, se muestra V-CLC-D01-warning antes de ejecutar la actualización.
- Si el contrato ya tenía escenario asignado, el flujo llega desde V-CLC-P04-warning.
- Mensaje de error si CLC-G01 detecta ausencia de fecha de inicio: "El contrato no tiene fecha de inicio registrada. Defina la fecha antes de asignar el escenario." → acción bloqueada.
- Tras confirmación, se recalcula el semáforo de cumplimiento (V-OUT-O16-ok).

---

## Navegación

```
lista-contratos:seleccionar-escenario → [Seleccionar SC-P03] → V-SC-P03-ok → [Confirmar asignación] → CLC-D01:actualizado → V-OUT-O16-ok
V-CLC-P04-warning:confirmar          → V-SC-P03-ok          → [Cancelar]                           → lista-contratos:sin-cambios
```
