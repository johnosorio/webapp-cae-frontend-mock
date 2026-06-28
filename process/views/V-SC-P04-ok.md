> ⚠ Pendiente confirmación cliente — no implementar hasta validación

# V-SC-P04-ok · Selección de escenario CAE — SC-P04 Empresario principal (RD 171/2004)

| Campo             | Valor                                                                              |
|-------------------|------------------------------------------------------------------------------------|
| ID Vista          | V-SC-P04-ok                                                                       |
| Proceso origen    | P-11 · Asignación de escenario CAE a un contrato                                  |
| Nodo              | SC-P04 (subgrafo SCEN)                                                            |
| Flujo             | :ok (selección confirmada de escenario EMPRESARIO_PRINCIPAL)                      |
| Actor             | ACT-A02 · Admin CAE                                                               |
| Pantalla anterior | Panel de contrato → selección de escenario normativo                              |
| Pantalla siguiente| → CLC-P04 (resolución del escenario en el contrato)                              |

---

## Qué muestra

- **Encabezado**: "Asignar escenario CAE — Selección de normativa aplicable"
- **Catálogo de escenarios** disponibles (SC-P01..SC-P07) con descripción de cada uno
- **Escenario seleccionado**: `SC-P04 — EMPRESARIO_PRINCIPAL (RD 171/2004)`
  - Descripción: empresa contratista que actúa como empresario principal en centro de trabajo propio
  - Normativa aplicable: RD 171/2004
  - Sujeto documental: empresario principal (contratista)
  - Nota: no aplica CAT-D04 (exclusivo de RD 1627/1997); se usa CAT-D02 y CAT-D03
- **Botón confirmar selección**: activo cuando se elige un escenario
- **Indicador de contrato**: nombre del contrato y proveedor afectado (solo lectura)

---

## Acciones disponibles

| Acción (CTA)              | Destino                                     | Condición        |
|---------------------------|---------------------------------------------|------------------|
| [Confirmar escenario SC-P04] | → CLC-P04 (resolución escenario)         | Siempre activo   |
| [Cancelar]                | → Panel de contrato (sin cambios)           | Siempre activo   |

---

## Reglas de comportamiento

- SC-P04 corresponde a EMPRESARIO_PRINCIPAL bajo RD 171/2004; el sistema **no** consulta CAT-D04 (RD 1627/1997 queda excluido).
- Al confirmar, el sistema resuelve CLC-P04 y pasa por CLC-G01 para determinar fase temporal (antes/durante).
- Si el contrato ya tiene un escenario asignado, la selección dispara el flujo `:warning` de CLC-P04 (ver V-CLC-P04-warning).
- Solo rol `cae-admin` puede asignar escenarios.

---

## Navegación

```
Admin CAE (SCEN · CLC-D03) → V-SC-P04-ok
V-SC-P04-ok → [Confirmar escenario SC-P04] → CLC-P04
V-SC-P04-ok → [Cancelar] → Panel contrato
```
