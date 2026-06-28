# V-CLC-P04-warning · Modal de confirmación — cambio de escenario CAE existente

> ⚠ **Pendiente confirmación cliente** — No implementar hasta validación del flujo P-11 con el cliente.

| Campo             | Valor                                                              |
|-------------------|-------------------------------------------------------------------|
| ID Vista          | V-CLC-P04-warning                                                 |
| Proceso origen    | P-11 · Asignación de escenario CAE a un contrato                 |
| Nodo              | CLC-P04                                                           |
| Flujo             | :warning                                                          |
| Actor             | ACT-A02 · Admin CAE                                               |
| Pantalla anterior | Selector de escenario normativo (subgrafo SCEN)                  |
| Pantalla siguiente| V-SC-Pxx-ok (si confirma) / Selector SCEN (si cancela)           |

---

## Qué muestra

- **Modal de confirmación** superpuesto sobre la pantalla de selección de escenario.
- **Escenario activo actual**: código + descripción (ej.: SC-P03 · Empresario principal).
- **Nuevo escenario propuesto**: código + descripción del escenario que se quiere asignar.
- **Aviso de impacto**:
  - Número de documentos que cambiarán de estado.
  - Número de sujetos afectados.
  - Indicación si hay documentos actualmente aprobados que quedarán como "no aplicable."
- **Pregunta de confirmación explícita**: "¿Confirmar el cambio de escenario normativo?"

---

## Acciones disponibles

| Acción (CTA)        | Destino                              | Condición      |
|---------------------|--------------------------------------|----------------|
| [Confirmar cambio]  | → CLC-P04 actualiza escenario → V-SC-Pxx-ok | Siempre activo |
| [Cancelar]          | → Selector SCEN (sin cambios)       | Siempre activo |

---

## Reglas de comportamiento

- Este modal se muestra únicamente cuando el contrato ya tiene un escenario CAE asignado previamente.
- Si el Admin CAE cancela, el escenario anterior se mantiene intacto y CLC-D01 no se modifica.
- Si el Admin CAE confirma, CLC-P04 sobreescribe el escenario y dispara el recálculo de CLC-D01 → OUT-O04.
- Si el cambio de escenario elimina documentos aprobados, se muestra un segundo aviso específico (CLC-D01 :warning) antes de ejecutar la cascada.

---

## Navegación

```
Selector SCEN
  → (CLC-P04 detecta escenario existente) → V-CLC-P04-warning (modal)

V-CLC-P04-warning → [Confirmar] → CLC-P04 actualiza → V-SC-Pxx-ok
V-CLC-P04-warning → [Cancelar]  → Selector SCEN (sin cambios)
```
