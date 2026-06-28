> ⚠ Pendiente confirmación cliente — no implementar hasta validación

# V-SC-P07-ok · Selección de escenario CAE — SC-P07 Coordinación especial multi-empresa (RD 171/2004)

| Campo             | Valor                                                                                  |
|-------------------|----------------------------------------------------------------------------------------|
| ID Vista          | V-SC-P07-ok                                                                           |
| Proceso origen    | P-11 · Asignación de escenario CAE a un contrato                                      |
| Nodo              | SC-P07 (subgrafo SCEN)                                                                |
| Flujo             | :ok (selección confirmada de escenario COORDINACION_ESPECIAL_MULTI_EMPRESA)           |
| Actor             | ACT-A02 · Admin CAE                                                                   |
| Pantalla anterior | Panel de contrato → selección de escenario normativo                                  |
| Pantalla siguiente| → CLC-P04 (resolución del escenario en el contrato)                                  |

---

## Qué muestra

- **Encabezado**: "Asignar escenario CAE — Selección de normativa aplicable"
- **Catálogo de escenarios** disponibles (SC-P01..SC-P07)
- **Escenario seleccionado**: `SC-P07 — COORDINACION_ESPECIAL_MULTI_EMPRESA (RD 171/2004)`
  - Descripción: actividades con presencia simultánea de múltiples empresas en el mismo centro de trabajo, requiriendo medidas especiales de coordinación
  - Normativa aplicable: RD 171/2004 con obligaciones reforzadas de coordinación
  - Sujeto documental: todos los concurrentes + empresario titular
  - Nota: mayor conjunto documental; puede incluir plan de coordinación de actividades empresariales (PCAE)
- **Indicación de impacto**: "Este escenario requiere el mayor conjunto documental — se aplican todas las categorías activas de CAT-D02 y CAT-D03"
- **Botón confirmar selección**: activo

---

## Acciones disponibles

| Acción (CTA)                  | Destino                                    | Condición        |
|-------------------------------|--------------------------------------------|------------------|
| [Confirmar escenario SC-P07]  | → CLC-P04 (resolución escenario)          | Siempre activo   |
| [Cancelar]                    | → Panel de contrato (sin cambios)          | Siempre activo   |

---

## Reglas de comportamiento

- SC-P07 es el escenario con mayor carga documental; aplica cuando hay tres o más empresas concurrentes en el mismo centro con necesidad de coordinación explícita.
- El sistema no consulta CAT-D04; aplica CAT-D02 y CAT-D03 en su totalidad.
- Tras confirmar, CLC-G01 verifica la fecha de inicio del contrato; si no está definida, dispara el flujo `:error` de CLC-G01 (ver proceso P-11).
- Si el contrato ya tiene un escenario asignado, se activa el flujo `:warning` de CLC-P04 (ver V-CLC-P04-warning).
- Solo rol `cae-admin`.

---

## Navegación

```
Admin CAE (SCEN · CLC-D03) → V-SC-P07-ok
V-SC-P07-ok → [Confirmar escenario SC-P07] → CLC-P04
V-SC-P07-ok → [Cancelar] → Panel contrato
```
