# V-CLC-D01-warning · Cambio de escenario — impacto en documentos aprobados

> ⚠ **PENDIENTE CONFIRMACIÓN CLIENTE (P-11)** — Esta vista forma parte del flujo de asignación de escenario CAE. No implementar hasta validación del cliente.

| Campo             | Valor |
|-------------------|-------|
| ID Vista          | V-CLC-D01-warning |
| Proceso origen    | P-11 · Asignación de escenario CAE a un contrato |
| Nodo              | CLC-D01 |
| Flujo             | :warning (cambio de escenario con documentos aprobados afectados) |
| Actor             | ACT-A02 · Admin CAE |
| Pantalla anterior | V-CLC-P04-warning (Admin confirma sobreescritura de escenario previo) → cascada OUT-O04 en curso |
| Pantalla siguiente| → Dashboard principal (confirmar cascada) · → V-SCEN-error (cancelar) |

---

## Qué muestra

- **Banner de advertencia ámbar**: "Atención — el cambio de escenario afecta a documentos ya aprobados"
- **Escenario anterior** vs. **escenario nuevo** (tabla comparativa)
- **Lista de documentos impactados** (documentos en estado `aprobado` que quedarán como `no aplicable` con el nuevo escenario):
  | Documento | Tipo | Proveedor | Estado actual | Estado tras cambio |
  |-----------|------|-----------|---------------|--------------------|
  | (nombre)  | (tipo) | (proveedor) | aprobado | no aplicable |
- **Aviso**: "Los documentos marcados como 'no aplicable' permanecerán en el histórico pero ya no contarán para el cumplimiento."
- **Conteo**: "X documentos aprobados quedarán como no aplicable"

---

## Acciones disponibles

| Acción (CTA)                    | Destino                    | Condición      |
|---------------------------------|----------------------------|----------------|
| [Confirmar cambio de escenario] | → CLC-D01 cascada OUT-O04  | Siempre activo |
| [Cancelar — mantener escenario anterior] | → V-SCEN-error (escenario previo restaurado) | Siempre activo |

---

## Reglas de comportamiento

- Esta advertencia aparece cuando el cambio de escenario provocaría que al menos un documento en estado `aprobado` pase a `no aplicable`.
- Al confirmar: CLC-P04 se actualiza con el nuevo escenario, OUT-O04 dispara la cascada y CLC-D01 es recalculado. Los documentos aprobados que ya no aplican quedan marcados como `no aplicable` en el histórico (no se eliminan).
- Al cancelar: el sistema revierte CLC-P04 al escenario anterior. CLC-D01 no se modifica. Los documentos aprobados mantienen su estado sin cambios.
- OUT-O16 (semáforo) se actualiza tras la confirmación para reflejar el nuevo estado de cumplimiento.
- La acción no es reversible tras confirmar — el estado previo solo es visible en el histórico de CLC-D01.

---

## Navegación

```
CLC-P04 (nuevo escenario) → CLC-D01 detecta documentos aprobados afectados → V-CLC-D01-warning
V-CLC-D01-warning → [Confirmar] → CLC-D01 actualizado → OUT-O04 cascada → OUT-O16 actualizado
V-CLC-D01-warning → [Cancelar]  → CLC-P04 revertido   → V-SCEN-error (escenario anterior restaurado)
```
