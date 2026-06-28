# V-AL-V01-deactivate · Alertas desactivadas por baja de proveedor

| Campo             | Valor                                                                                    |
|-------------------|------------------------------------------------------------------------------------------|
| ID Vista          | V-AL-V01-deactivate                                                                     |
| Proceso origen    | P-06 · Alertas / P-BJ · Baja de proveedor                                              |
| Nodo              | AL-V01                                                                                  |
| Flujo             | :deactivate                                                                             |
| Actor             | Sistema · visible a ACT-A01 · Técnico PRL si intenta acceder a alertas de proveedor dado de baja |
| Pantalla anterior | V-AL-V01-ok / cualquier referencia a alerta de proveedor dado de baja                  |
| Pantalla siguiente| Lista de proveedores activos / V-AL-V01-ok (resto de alertas activas)                  |

---

## Qué muestra

- Mensaje informativo destacado: "Las alertas de este proveedor han sido desactivadas"
- Razón de la desactivación: "Proveedor dado de baja el {fecha de baja}"
- Nombre y CIF del proveedor dado de baja
- Indicador de estado del proveedor: etiqueta `INACTIVO` en rojo
- Tabla de histórico de alertas desactivadas (solo lectura):
  - Columnas: Tipo de alerta, Sujeto, Tipo de documento, Fecha de detección, Fecha de desactivación
  - Estado de cada fila: `DESACTIVADA`
- Aviso: "Las alertas desactivadas no tienen impacto en el semáforo de cumplimiento."

---

## Acciones disponibles

| Acción (CTA)                        | Destino                              | Condición         |
|-------------------------------------|--------------------------------------|-------------------|
| [Ver historial de alertas desactivadas] | Tabla histórico (modo consulta)  | Siempre disponible|
| [Volver a alertas activas]          | → V-AL-V01-ok                        | Siempre disponible|
| [Ver proveedor]                     | → ficha del proveedor (modo consulta)| Siempre disponible|

---

## Reglas de comportamiento

- Esta vista se activa cuando BJ-P03 ejecutó BJ-D03, que desactivó las alertas del proveedor al procesarse la baja.
- `GET /alertas` no devuelve alertas de proveedores inactivos; el acceso directo a una alerta de un proveedor dado de baja redirige aquí.
- El histórico de alertas desactivadas es accesible en modo consulta exclusivamente: no se pueden subir documentos ni realizar acciones sobre alertas desactivadas.
- No es posible reactivar alertas desde esta vista; la reactivación requiere reactivar el proveedor por un flujo separado (fuera del alcance de P-06).
- Si el proveedor tiene alertas en múltiples sujetos (varios contratos, trabajadores, vehículos), todos aparecen en el histórico agrupados.

---

## Navegación

```
V-AL-V01-ok:ok → click alerta proveedor inactivo → V-AL-V01-deactivate → [Volver a alertas activas] → V-AL-V01-ok
BJ-P03:ok → BJ-D03 desactiva alertas → V-AL-V01-deactivate (acceso automático al consultar el proveedor)
```
