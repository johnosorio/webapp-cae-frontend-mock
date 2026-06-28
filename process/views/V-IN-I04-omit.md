# V-IN-I04-omit · Solicitud batch registrada — pendiente asíncrono (Q48)

> ⚠ **PENDIENTE Q48** — El comportamiento síncrono vs. asíncrono de IN-I04 está pendiente de confirmación de negocio. Esta vista aplica si se confirma el modo asíncrono.

| Campo             | Valor |
|-------------------|-------|
| ID Vista          | V-IN-I04-omit |
| Proceso origen    | P-10 · Carga masiva de documentos por PRL |
| Nodo              | IN-I04 |
| Flujo             | :omit (modo asíncrono — respuesta sin esperar procesamiento) |
| Actor             | ACT-A01 · Técnico PRL |
| Pantalla anterior | V-IN-I04-ok (batch enviado en modo asíncrono) |
| Pantalla siguiente| → V-OUT-O16-partial (semáforo en estado PENDIENTE) |

---

## Qué muestra

- **Banner informativo azul**: "Solicitud registrada — procesamiento en curso"
- **Referencia de batch**: ID de la solicitud batch registrada en IN-I04
- **Lista de documentos solicitados** con estado "PENDIENTE" para cada ítem
- **Semáforo OUT-O16** con estado `PENDIENTE` (no `CUMPLE` ni `NO CUMPLE`) hasta que cada documento sea procesado
- **Nota Q48**: "El sistema está procesando los documentos de forma asíncrona. El estado se actualizará cuando cada documento complete su ciclo."
- **Sin botón de acción activo** — el procesamiento es automático

---

## Acciones disponibles

| Acción (CTA)              | Destino                   | Condición      |
|---------------------------|---------------------------|----------------|
| [Consultar estado actual] | → V-OUT-O16-partial        | Siempre activo |
| [Volver al dashboard]     | → Dashboard principal      | Siempre activo |

---

## Reglas de comportamiento

- **Q48 PENDIENTE**: este flujo solo aplica si IN-I04 opera en modo asíncrono. Si opera síncronamente, se usa V-IN-I04-ok directamente sin pasar por esta vista.
- OUT-O16 permanece en estado PENDIENTE mientras al menos un documento del batch no haya completado su ciclo (FIL-P01 → FIL-G03 → FIL-S04/FIL-S05).
- El Técnico PRL puede seguir navegando el portal mientras el batch se procesa — esta pantalla no bloquea.
- Cuando todos los documentos del batch completan procesamiento, OUT-O16 pasa a CUMPLE o NO_CUMPLE según el resultado.

---

## Navegación

```
IN-I04 (modo asíncrono) → V-IN-I04-omit
V-IN-I04-omit → [Consultar estado actual] → V-OUT-O16-partial (semáforo PENDIENTE)
V-IN-I04-omit → [Volver al dashboard]     → Dashboard principal
```
