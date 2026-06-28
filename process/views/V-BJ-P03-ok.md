# V-BJ-P03-ok · Baja de proveedor ejecutada — notificación al Admin CAE

| Campo             | Valor                                                                     |
|-------------------|---------------------------------------------------------------------------|
| ID Vista          | V-BJ-P03-ok                                                               |
| Proceso origen    | P-07 · Baja lógica y recálculo automático de riesgo (CRON)               |
| Nodo              | BJ-P03                                                                    |
| Flujo             | :ok                                                                       |
| Actor             | ACT-A02 · Admin CAE (lectura de notificación) — ejecución por Sistema (CRON) |
| Pantalla anterior | CRON detecta proveedor inactivo en Portal de Proveedores → BJ-P03        |
| Pantalla siguiente| Lista de proveedores · Panel de logs del sistema                         |

---

## Qué muestra

- Notificación con etiqueta: **"Baja lógica de proveedor ejecutada"**
- Nombre y CIF del proveedor dado de baja
- Fecha y hora exacta de la baja (ISO 8601)
- Efectos ejecutados por el sistema:
  - "Alertas desactivadas: N alertas" (cantidad exacta desactivada por BJ-D03 en AL-V01)
  - "OUT-O15 invocado: PATCH /proveedores/{id}/baja ejecutado ✓"
- Nota informativa destacada: **"La baja lógica no elimina registros históricos — los documentos y auditorías permanecen accesibles"**
- Estado del proveedor en el sistema: **inactivo**

---

## Acciones disponibles

| Acción (CTA)                   | Destino                              | Condición                        |
|--------------------------------|--------------------------------------|----------------------------------|
| [Ver detalle del proveedor]    | → perfil del proveedor (modo consulta) | Siempre disponible              |
| [Ver alertas desactivadas]     | → V-AL-V01-deactivate                | Siempre disponible              |
| [Volver al log]                | → panel de logs del sistema          | Siempre disponible              |

---

## Reglas de comportamiento

- **Visibilidad**: esta vista es accesible exclusivamente para el rol `cae-admin`.
- **Baja lógica, no física**: BJ-P03 ejecutó `PATCH /proveedores/{id}/baja` via OUT-O15. El proveedor queda marcado como `inactivo` en el sistema pero no se eliminan datos.
- **Alertas**: BJ-D03 desactivó todas las alertas activas asociadas al proveedor en AL-V01. Las alertas desactivadas no se eliminan; quedan registradas con estado "desactivada por baja".
- **Documentos y auditorías**: los documentos del proveedor y todos los eventos de auditoría permanecen intactos y accesibles en modo consulta. No se puede realizar ninguna acción de negocio sobre ellos.
- **Sin nuevas alertas**: tras la baja, el proveedor no recibirá nuevas alertas ni notificaciones del sistema.
- **Perfil en modo consulta**: el enlace al detalle del proveedor abre la ficha en modo de solo lectura. Los controles de edición están deshabilitados.

---

## Navegación

```
CRON:baja-detectada → [BJ-P03 ejecutado] → V-BJ-P03-ok → [Ver detalle]          → perfil-proveedor:consulta
                                                         → [Ver alertas]          → V-AL-V01-deactivate
                                                         → [Volver al log]        → panel-logs-sistema
```
