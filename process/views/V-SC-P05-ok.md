> ⚠ Pendiente confirmación cliente — no implementar hasta validación

# V-SC-P05-ok · Selección de escenario CAE — SC-P05 Concurrencia en centro ajeno (RD 171/2004)

| Campo             | Valor                                                                              |
|-------------------|------------------------------------------------------------------------------------|
| ID Vista          | V-SC-P05-ok                                                                       |
| Proceso origen    | P-11 · Asignación de escenario CAE a un contrato                                  |
| Nodo              | SC-P05 (subgrafo SCEN)                                                            |
| Flujo             | :ok (selección confirmada de escenario CONCURRENCIA_CENTRO_AJENO)                |
| Actor             | ACT-A02 · Admin CAE                                                               |
| Pantalla anterior | Panel de contrato → selección de escenario normativo                              |
| Pantalla siguiente| → CLC-P04 (resolución del escenario en el contrato)                              |

---

## Qué muestra

- **Encabezado**: "Asignar escenario CAE — Selección de normativa aplicable"
- **Catálogo de escenarios** disponibles (SC-P01..SC-P07) con descripción
- **Escenario seleccionado**: `SC-P05 — CONCURRENCIA_CENTRO_AJENO (RD 171/2004)`
  - Descripción: empresa contratista que trabaja en un centro de trabajo de otra empresa (concurrencia de actividades empresariales)
  - Normativa aplicable: RD 171/2004
  - Sujeto documental: empresario concurrente (subcontratista o empresa visitante)
  - Nota: no aplica CAT-D04; se usa CAT-D02 y CAT-D03
- **Indicador fase temporal**: "antes de inicio" o "durante" (determinado tras confirmar por CLC-G01)
- **Botón confirmar selección**: activo

---

## Acciones disponibles

| Acción (CTA)                  | Destino                                    | Condición        |
|-------------------------------|--------------------------------------------|------------------|
| [Confirmar escenario SC-P05]  | → CLC-P04 (resolución escenario)          | Siempre activo   |
| [Cancelar]                    | → Panel de contrato (sin cambios)          | Siempre activo   |

---

## Reglas de comportamiento

- SC-P05 aplica cuando los trabajadores de la empresa contratista operan en un centro de trabajo que no pertenece al empresario principal (concurrencia externa).
- El sistema no consulta CAT-D04; los documentos requeridos se determinan a partir de CAT-D02 y CAT-D03.
- Tras confirmar, CLC-G01 determina si el contrato está en fase «antes» (→ CLC-S01) o «durante» (→ CLC-S02).
- Si el contrato ya tiene un escenario asignado previo, se activa el flujo `:warning` de CLC-P04 (ver V-CLC-P04-warning).
- Solo rol `cae-admin`.

---

## Navegación

```
Admin CAE (SCEN · CLC-D03) → V-SC-P05-ok
V-SC-P05-ok → [Confirmar escenario SC-P05] → CLC-P04
V-SC-P05-ok → [Cancelar] → Panel contrato
```
