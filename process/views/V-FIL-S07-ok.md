# V-FIL-S07-ok · Estado documento — eliminado lógicamente (visible en histórico)

| Campo             | Valor                                                                  |
|-------------------|------------------------------------------------------------------------|
| ID Vista          | V-FIL-S07-ok                                                           |
| Proceso origen    | P-09 · Consulta de histórico de versiones de documento                 |
| Nodo              | FIL-S07                                                                |
| Flujo             | :ok (documento en estado eliminado visible en histórico)               |
| Actor             | ACT-A01 (Técnico PRL) · ACT-A02 (Admin CAE)                           |
| API               | GET /documentos/{id}/versiones → devuelve versión con estado ELIMINADO |
| Pantalla anterior | V-OUT-O07-with-deleted (histórico con versiones eliminadas)            |
| Pantalla siguiente| → V-OUT-O07-ok · → lista de documentos del contrato                   |

---

## Qué muestra

- **Cabecera del documento**: nombre del tipo de documento · Proveedor · Contrato · ID documento.
- **Badge de estado**: "ELIMINADO" en rojo con icono de papelera.
- **Fecha y hora de eliminación**: quién eliminó y cuándo (usuario + timestamp).
- **Motivo de eliminación** (si fue registrado): campo de texto con el motivo indicado por el usuario.
- **Versión eliminada**: número de versión afectada.
- **Historial de versiones**: lista completa de versiones del documento, con la versión eliminada destacada visualmente.
- **Versiones anteriores**: si existen versiones previas aprobadas, aparecen como versiones disponibles con enlace a cada una.
- **Nota de auditoría**: "Este documento ha sido eliminado lógicamente. El fichero original permanece almacenado por trazabilidad."

---

## Acciones disponibles

| Acción (CTA)                | Destino                        | Condición                                    |
|-----------------------------|--------------------------------|----------------------------------------------|
| [Ver versión anterior]      | → descarga versión anterior    | Si existen versiones previas aprobadas       |
| [Ver histórico completo]    | → V-OUT-O07-ok                 | Siempre                                      |
| [Volver a la lista]         | → lista documentos del contrato| Siempre                                      |

---

## Reglas de comportamiento

- FIL-S07 es un estado de eliminación **lógica** — el documento sigue en base de datos y es recuperable por auditoría pero no es operativamente válido.
- Este estado es visible en el histórico de versiones (GET /documentos/{id}/versiones) pero el documento **no aparece en la lista activa** del contrato.
- No existe botón de restauración en v1; la restauración requiere acción de administración de sistema fuera del portal.
- Si una versión en estado FIL-S07 es la única versión existente, el tipo de documento se muestra como "sin presentar" en el semáforo de cumplimiento (OUT-O16).
- Un documento en FIL-S07 **no puede ser enviado a revisión** ni generar alertas de caducidad.

---

## Navegación

```
GET /documentos/{id}/versiones → versión con estado ELIMINADO → V-FIL-S07-ok
V-OUT-O07-with-deleted → [ver versión eliminada] → V-FIL-S07-ok
V-FIL-S07-ok → [Ver histórico completo] → V-OUT-O07-ok
```
