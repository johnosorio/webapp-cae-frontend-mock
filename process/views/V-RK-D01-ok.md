# V-RK-D01-ok · Nivel de riesgo del proveedor — Asignado/Actualizado

| Campo             | Valor                                                                           |
|-------------------|---------------------------------------------------------------------------------|
| ID Vista          | V-RK-D01-ok                                                                     |
| Proceso origen    | P-01 · Homologación y gestión de riesgo                                         |
| Nodo              | RK-D01                                                                          |
| Flujo             | :ok                                                                             |
| Actor             | Sistema (CRON) · visible a ACT-A01 · Admin CAE · ACT-A02 · Usuario interno     |
| Pantalla anterior | Sincronización CRON desde Portal de Proveedores (BJ-P01 / IN-I01)              |
| Pantalla siguiente| Lista de proveedores · Detalle del proveedor · V-RK-D02-adjust                 |

---

## Qué muestra

- Panel informativo con encabezado "Nivel de riesgo asignado"
- Datos del proveedor:
  - Nombre del proveedor
  - CIF
- Nivel de riesgo actual con etiqueta visual:
  - A — Riesgo crítico
  - B — Riesgo alto
  - C — Riesgo medio
  - D — Riesgo bajo
- Origen del nivel: "Portal de Proveedores — fuente maestra" (solo lectura desde CAE)
- Fecha y hora de la última actualización (proveniente de la sincronización BJ-P01)
- Sección de herencia:
  - Contratos del proveedor: nivel heredado (RK-D02) con indicación "heredado de proveedor" o "ajustado manualmente"
  - Trabajadores del proveedor: nivel heredado (RK-D03) con indicación equivalente
  - Vehículos: no heredan nivel de riesgo; tienen paquete fijo de 3 documentos (RK-D04)
- Botón de ajuste visible solo para nivel contrato (RK-D02), no para nivel proveedor

---

## Acciones disponibles

| Acción (CTA)                  | Destino                          | Condición                                               |
|-------------------------------|----------------------------------|---------------------------------------------------------|
| [Ajustar nivel de contrato]   | → V-RK-D02-adjust                | Visible solo para contratos (RK-D02); no para proveedor |
| [Ver histórico de cambios]    | → tabla RK-D05                   | Siempre visible                                         |
| [Volver]                      | → detalle del proveedor          | Siempre visible                                         |

---

## Reglas de comportamiento

- El nivel de riesgo del proveedor (RK-D01) es de solo lectura en CAE; la fuente maestra es el Portal de Proveedores.
- CAE no expone ningún control para modificar RK-D01 directamente; el botón de ajuste aplica únicamente a RK-D02 (nivel contrato).
- El nivel de vehículo (RK-D04) no hereda el nivel del proveedor; tiene un paquete fijo de 3 documentos requeridos independiente del nivel.
- Cuando RK-D02 de un contrato ha sido ajustado manualmente, se muestra la etiqueta "ajustado manualmente" junto al nivel, con fecha del ajuste.
- Si la sincronización BJ-P01 actualiza el nivel del proveedor, los contratos con herencia automática (no ajustados) actualizan su nivel en el siguiente ciclo; los ajustados manualmente mantienen su nivel hasta que el PRL lo revierta.
- La vista es informativa para ACT-A02; ACT-A01 (Técnico PRL) puede navegar a V-RK-D02-adjust desde aquí.

---

## Navegación

```
BJ-P01/IN-I01 [CRON] → RK-D01 actualizado → V-RK-D01-ok
  → [Ajustar nivel de contrato] → V-RK-D02-adjust
  → [Ver histórico de cambios]  → tabla RK-D05
  → [Volver]                    → detalle del proveedor
```
