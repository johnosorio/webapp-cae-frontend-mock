# V-OUT-O16-no-cumple · Semáforo rojo — el proveedor no cumple los requisitos documentales

| Campo             | Valor                                                        |
|-------------------|--------------------------------------------------------------|
| ID Vista          | V-OUT-O16-no-cumple                                         |
| Proceso origen    | P-05 · Semáforo de cumplimiento de contrato                 |
| Nodo              | OUT-O16                                                     |
| Flujo             | :no-cumple                                                  |
| Actor             | ACT-A01 · Técnico PRL / ACT-A02 · Admin CAE                 |
| Pantalla anterior | Lista de contratos / Vista detalle proveedor                |
| Pantalla siguiente| V-FIL-P01-ok (para subir documentos pendientes)             |

---

## Qué muestra

- **Indicador rojo prominente**: "No cumple" con icono de alerta.
- **Resumen de incumplimiento**:
  - Número de documentos bloqueantes (obligatorios ausentes o caducados)
  - Número de sujetos afectados (trabajadores, centros de trabajo, proveedor)
  - Porcentaje de cumplimiento actual (ej.: 43%)
- **Tabla de documentos bloqueantes** con columnas: Tipo de documento · Sujeto · Estado (ausente / caducado) · Fecha límite si aplica.
- **Contratos activos del proveedor** con su estado de cumplimiento.
- **Urgencia por vencimiento**: resalta en rojo los documentos con fecha límite más próxima.

---

## Acciones disponibles

| Acción (CTA)            | Destino                           | Condición                      |
|-------------------------|-----------------------------------|--------------------------------|
| [Subir documento]       | → V-FIL-P01-ok                    | PRL o Admin CAE                |
| [Ver histórico]         | → V-OUT-O07-ok                    | Siempre activo                 |
| [Descargar informe]     | → GET /contratos/{id}/cumplimiento/pdf | Admin CAE                 |
| [Enviar alerta]         | → AL-P02 (trigger manual)        | Solo Admin CAE                 |

---

## Reglas de comportamiento

- OUT-O16 se recalcula automáticamente cada vez que cambia el estado de un documento del proveedor (FIL-S04 → aprobado, FIL-S06 → caducado).
- El estado `no-cumple` impide el avance al estado `ok` del semáforo hasta que todos los documentos bloqueantes estén aportados y aprobados.
- Si el proveedor tiene activo un bloqueo de acceso (BJ-G01), se muestra un badge adicional "Acceso bloqueado" junto al semáforo.
- El cálculo tiene en cuenta el escenario CAE activo (CLC-P04) y los flags OB/OP/NA de CAT-D01/D04.

---

## Navegación

```
Lista contratos o Vista detalle proveedor
  → (OUT-O16 calcula NO_CUMPLE) → V-OUT-O16-no-cumple

V-OUT-O16-no-cumple → [Subir documento]  → V-FIL-P01-ok
V-OUT-O16-no-cumple → [Ver histórico]    → V-OUT-O07-ok
V-OUT-O16-no-cumple → [Descargar informe]→ PDF informe cumplimiento
```
