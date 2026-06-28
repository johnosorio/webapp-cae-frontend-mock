> ⚠ Pendiente confirmación cliente — no implementar hasta validación

# V-SC-P06-ok · Selección de escenario CAE — SC-P06 Empresario titular sin trabajadores Ontime (RD 171/2004)

| Campo             | Valor                                                                                            |
|-------------------|--------------------------------------------------------------------------------------------------|
| ID Vista          | V-SC-P06-ok                                                                                     |
| Proceso origen    | P-11 · Asignación de escenario CAE a un contrato                                                |
| Nodo              | SC-P06 (subgrafo SCEN)                                                                          |
| Flujo             | :ok (selección confirmada de escenario EMPRESARIO_TITULAR_SIN_TRABAJADORES_ONTIME)              |
| Actor             | ACT-A02 · Admin CAE                                                                             |
| Pantalla anterior | Panel de contrato → selección de escenario normativo                                            |
| Pantalla siguiente| → CLC-P04 (resolución del escenario en el contrato)                                            |

---

## Qué muestra

- **Encabezado**: "Asignar escenario CAE — Selección de normativa aplicable"
- **Catálogo de escenarios** disponibles (SC-P01..SC-P07)
- **Escenario seleccionado**: `SC-P06 — EMPRESARIO_TITULAR_SIN_TRABAJADORES_ONTIME (RD 171/2004)`
  - Descripción: empresa titular del centro de trabajo que no tiene empleados propios de Ontime; solo subcontratistas acceden al centro
  - Normativa aplicable: RD 171/2004
  - Sujeto documental: empresario titular
  - Nota: no aplica CAT-D04; el conjunto documental es reducido al no haber trabajadores propios de Ontime en el centro
- **Indicación de impacto**: "Con este escenario el conjunto documental exigido es menor — aplica solo documentos del empresario titular"
- **Botón confirmar selección**: activo

---

## Acciones disponibles

| Acción (CTA)                  | Destino                                    | Condición        |
|-------------------------------|--------------------------------------------|------------------|
| [Confirmar escenario SC-P06]  | → CLC-P04 (resolución escenario)          | Siempre activo   |
| [Cancelar]                    | → Panel de contrato (sin cambios)          | Siempre activo   |

---

## Reglas de comportamiento

- SC-P06 aplica cuando la empresa es titular del centro pero sus trabajadores propios (de Ontime) no acceden al mismo; la documentación exigida es la del empresario titular bajo RD 171/2004.
- No se activa SCEN-D01 ni se consulta CAT-D04.
- Tras confirmar, CLC-G01 determina la fase temporal y consolida el conjunto documental en CLC-D01.
- Si el contrato ya tiene un escenario asignado, se activa flujo `:warning` de CLC-P04.
- Solo rol `cae-admin`.

---

## Navegación

```
Admin CAE (SCEN · CLC-D03) → V-SC-P06-ok
V-SC-P06-ok → [Confirmar escenario SC-P06] → CLC-P04
V-SC-P06-ok → [Cancelar] → Panel contrato
```
