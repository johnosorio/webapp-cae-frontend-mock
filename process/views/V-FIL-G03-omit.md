# V-FIL-G03-omit · Sin revisor — documento en espera sin acción (flujo :omit)

| Campo             | Valor                                                            |
|-------------------|------------------------------------------------------------------|
| ID Vista          | V-FIL-G03-omit                                                  |
| Proceso origen    | P-04 · Aprobación / Rechazo de documento                        |
| Nodo              | FIL-G03                                                         |
| Flujo             | :omit (sin revisor disponible — documento permanece en FIL-S03) |
| Actor             | (ningún actor activo — estado de espera pasivo)                 |
| Pantalla anterior | V-FIL-S03-ok (documento en cola de revisión sin revisor)        |
| Pantalla siguiente| → V-FIL-G03-ok (cuando un revisor accede y actúa)              |

---

## Qué muestra

- **Indicador de estado** "Pendiente de revisión" (sin cambios respecto a FIL-S03).
- **Estado del documento**: "cargado — pendiente de revisión" (FIL-S03).
- **Tiempo en cola**: tiempo transcurrido desde la carga del documento.
- **Aviso informativo**: "Este documento no ha sido revisado todavía. Está en espera de que un Técnico PRL o Admin CAE lo evalúe."
- **Lista de documentos pendientes** para el revisor (si la vista es el panel de revisión del revisor).
- **Sin botones de aprobación ni rechazo** disponibles — el flujo omit representa la ausencia de acción del revisor, no un estado que el usuario final vea directamente.

---

## Acciones disponibles

| Acción (CTA)           | Destino                  | Condición                                    |
|------------------------|--------------------------|----------------------------------------------|
| [Acceder a revisión]   | → V-FIL-G03-ok           | Solo disponible para cae-equipo-prl o cae-admin |
| [Volver]               | → lista de documentos    | Siempre activo                               |

---

## Reglas de comportamiento

- **FIL-D03 NO registra** evento de revisión en el flujo :omit; no ha ocurrido ninguna decisión.
- El documento **permanece en FIL-S03** indefinidamente hasta que un revisor actúe.
- No se generan alertas automáticas por ausencia de revisor en este flujo (pendiente de definición de SLA de revisión).
- Los botones de Aprobar y Rechazar **no están presentes** en esta vista — el flujo :omit modela un estado del sistema, no una pantalla de interacción directa para el usuario final.
- Cuando un revisor con el rol adecuado accede y abre el documento, se navega directamente a V-FIL-G03-ok donde sí están disponibles las acciones.

---

## Navegación

```
V-FIL-S03-ok
  → (tiempo pasa, ningún revisor actúa)
    → estado :omit en FIL-G03
      → V-FIL-G03-omit (vista informativa / panel del revisor)
        → [Acceder a revisión]  → V-FIL-G03-ok (revisor actúa)
        → [Volver]              → lista de documentos
```
