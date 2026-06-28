# V-RK-P01-ok · Homologación de proveedor — riesgo asignado

| Campo             | Valor |
|-------------------|-------|
| ID Vista          | V-RK-P01-ok |
| Proceso origen    | P-01 · Homologación de proveedor y asignación de riesgo |
| Nodo              | RK-P01 |
| Flujo             | :ok (happy path) |
| Actor             | Sistema (CRON BJ-P01) / ACT-A01 · Técnico PRL (visualización) |
| Pantalla anterior | Dashboard principal (tras sincronización CRON con Portal de Proveedores) |
| Pantalla siguiente| → V-RK-D01-ok (ver detalle nivel de riesgo asignado) |

---

## Qué muestra

- **Tarjeta / banner de confirmación verde**: "Proveedor homologado correctamente"
- **Ficha de proveedor** con:
  - Nombre del proveedor
  - ID interno en CAE
  - Nivel de riesgo asignado (A / B / C / D) con badge de color
  - Origen del riesgo: "Portal de Proveedores" (ACT-A03)
  - Fecha de última sincronización CRON
- **Herencia activada**: indicador de que el nivel se ha propagado a RK-D02 (contratos) y RK-D03 (trabajadores)
- **RK-D04 (vehículos)**: nota informativa — "El paquete fijo de 3 documentos para vehículos ha sido asignado automáticamente"
- **Enlace** a la ficha completa de nivel de riesgo (→ V-RK-D01-ok)

---

## Acciones disponibles

| Acción (CTA)            | Destino               | Condición                                    |
|-------------------------|-----------------------|----------------------------------------------|
| [Ver detalle de riesgo] | → V-RK-D01-ok         | Siempre activo                               |
| [Ajustar riesgo contrato] | → V-RK-D02-adjust   | Solo si el Técnico PRL necesita ajuste manual |
| [Ir a documentación]    | → V-CLC-G01-antes     | Si el contrato está en fase ANTES_INICIO      |
| [Volver al dashboard]   | → Dashboard principal | Siempre activo                               |

---

## Reglas de comportamiento

- Esta vista se genera cuando la sincronización CRON (BJ-P01 → IN-I01) completa con éxito y RK-D01 es creado o actualizado.
- El nivel de riesgo proviene de ACT-A03 (Portal de Proveedores) — **CAE no puede modificar RK-D01 directamente**; solo puede ajustar a nivel de contrato (RK-D02) vía V-RK-D02-adjust.
- La herencia automática a RK-D02 y RK-D03 ya se ha ejecutado antes de que se muestre esta pantalla.
- RK-D05 ha registrado el cambio (origen=Portal, actor=sistema, fecha, motivo=ingesta_cron).
- Si el proveedor ya existía en CAE con un nivel previo diferente, se muestra también el nivel anterior en la ficha ("Nivel anterior: B → Nuevo: C").

---

## Navegación

```
CRON BJ-P01 → IN-I01 (sync) → RK-D01 creado/actualizado → V-RK-P01-ok
V-RK-P01-ok → [Ver detalle de riesgo]    → V-RK-D01-ok
V-RK-P01-ok → [Ajustar riesgo contrato] → V-RK-D02-adjust
V-RK-P01-ok → [Volver al dashboard]     → Dashboard principal
```
