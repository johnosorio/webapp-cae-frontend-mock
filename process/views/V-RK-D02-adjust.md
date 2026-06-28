# V-RK-D02-adjust · Ajuste manual del nivel de riesgo del contrato

| Campo             | Valor                                                                              |
|-------------------|------------------------------------------------------------------------------------|
| ID Vista          | V-RK-D02-adjust                                                                    |
| Proceso origen    | P-01 · Homologación y gestión de riesgo                                            |
| Nodo              | RK-D02                                                                             |
| Flujo             | :adjust                                                                            |
| Actor             | ACT-A01 · Técnico PRL                                                              |
| Pantalla anterior | V-RK-D01-ok → [Ajustar nivel de contrato]                                          |
| Pantalla siguiente| V-RK-D01-ok (tras guardar correctamente) · V-RK-D03-inherit-error (si conflicto)  |

---

## Qué muestra

- Encabezado: "Ajuste manual del nivel de riesgo — Contrato"
- Datos del contrato en contexto (solo lectura):
  - Nombre del contrato
  - Identificador interno del contrato
  - Proveedor asociado (nombre y CIF)
- Nivel de riesgo actual heredado del proveedor (RK-D01), con etiqueta visual (A/B/C/D) y texto "(heredado del proveedor)"
- Selector de nuevo nivel de riesgo con cuatro opciones y su descripción:
  - A — Riesgo crítico
  - B — Riesgo alto
  - C — Riesgo medio
  - D — Riesgo bajo
- Campo de texto obligatorio: "Motivo del ajuste" (mínimo 10 caracteres)
- Aviso destacado: "Este ajuste desvincula el nivel del contrato de la herencia automática del proveedor. Futuros cambios en el nivel del proveedor no actualizarán este contrato automáticamente."
- Sección de histórico de ajustes anteriores (RK-D05):
  - Fecha del ajuste
  - Usuario ejecutor
  - Nivel anterior → nivel nuevo
  - Motivo registrado

---

## Acciones disponibles

| Acción (CTA)                    | Destino                                   | Condición                                                       |
|---------------------------------|-------------------------------------------|-----------------------------------------------------------------|
| [Guardar ajuste]                | → PATCH OUT-O11 → V-RK-D01-ok            | Activo solo cuando se selecciona un nivel y el motivo es valido |
| [Cancelar]                      | → V-RK-D01-ok sin cambios                | Siempre visible                                                 |
| [Restaurar herencia automática] | → nivel vuelve a RK-D01 del proveedor    | Visible solo si el contrato ya tiene un ajuste manual previo    |

---

## Reglas de comportamiento

- El campo "Motivo del ajuste" es obligatorio y debe tener un mínimo de 10 caracteres; el botón [Guardar ajuste] permanece deshabilitado si no se cumple.
- Mensaje de error si el motivo es demasiado corto: "El motivo del ajuste debe tener al menos 10 caracteres."
- Al guardar, se realiza `PATCH /niveles-riesgo/asociacion/{id}` (endpoint OUT-O11) con el nuevo nivel y el motivo.
- Tras el PATCH exitoso, RK-D05 registra: `origen=usuario`, identificador del usuario ejecutor, fecha y hora, nivel anterior, nivel nuevo, motivo literal.
- El contrato queda marcado internamente como "nivel ajustado manualmente"; deja de heredar cambios automáticos del proveedor hasta que se restaure la herencia.
- El ajuste NO es retroactivo: no afecta a contratos ya cerrados ni a documentos ya validados con el nivel anterior.
- [Restaurar herencia automática] elimina el ajuste manual y aplica de nuevo el nivel actual de RK-D01; también queda registrado en RK-D05 con `origen=restauracion`.
- Si se detecta un conflicto al guardar (p.ej. el contrato fue eliminado mientras el usuario editaba), se redirige a V-RK-D03-inherit-error con el detalle del conflicto.
- La vista es accesible exclusivamente para el rol `cae-equipo-prl` (ACT-A01); `cae-admin` puede ver el histórico RK-D05 pero no realiza ajustes desde esta vista.

---

## Navegación

```
V-RK-D01-ok → [Ajustar nivel de contrato] → V-RK-D02-adjust
  → [Guardar ajuste]                → PATCH OUT-O11 → V-RK-D01-ok
  → [Cancelar]                      → V-RK-D01-ok (sin cambios)
  → [Restaurar herencia automática] → nivel = RK-D01 del proveedor → V-RK-D01-ok
  → [conflicto detectado]           → V-RK-D03-inherit-error
```
