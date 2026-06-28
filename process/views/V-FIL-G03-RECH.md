# V-FIL-G03-RECH · Confirmación de rechazo de documento con motivo

| Campo             | Valor                                                                  |
|-------------------|------------------------------------------------------------------------|
| ID Vista          | V-FIL-G03-RECH                                                        |
| Proceso origen    | P-04 · Aprobación / Rechazo de documento                              |
| Nodo              | FIL-G03                                                               |
| Flujo             | :error (rechazo con motivo → FIL-S05)                                 |
| Actor             | ACT-A01 · Técnico PRL / ACT-A02 · Admin CAE                          |
| Pantalla anterior | V-FIL-G03-ok (tras ejecutar rechazo con motivo completo)              |
| Pantalla siguiente| → V-AL-V01-ok (alertas del proveedor) · → lista documentos pendientes |

---

## Qué muestra

- **Banner rojo** con título "Documento rechazado".
- **Resumen del documento** rechazado:
  - Nombre del archivo
  - Tipo de documento
  - Proveedor
  - Sujeto documental (proveedor / contrato / trabajador / sujeto v3.1)
  - Versión rechazada (versión N)
- **Motivo de rechazo** tal y como lo introdujo el revisor (campo de texto completo).
- **Fecha y hora del rechazo** (timestamp del servidor).
- **Nombre del revisor** que ejecutó la acción (Técnico PRL o Admin CAE).
- **Estado actualizado** del documento: "rechazado" (FIL-S05).
- **Aviso informativo**: "El Técnico PRL que subió el documento ha sido notificado. Puede subir una nueva versión corregida."
- **Referencia al evento de auditoría**: enlace al registro AUD-D02 en FIL-D03.

---

## Acciones disponibles

| Acción (CTA)                  | Destino                           | Condición          |
|-------------------------------|-----------------------------------|--------------------|
| [Ver alertas del proveedor]   | → V-AL-V01-ok                    | Siempre activo     |
| [Ir a lista de documentos]    | → lista pendientes de revisión    | Siempre activo     |
| [Ver histórico de versiones]  | → V-OUT-O07-ok                   | Siempre activo     |

---

## Reglas de comportamiento

- **FIL-D03** registra el evento AUD-D02 con: actor (revisor), acción "rechazar", motivo literal, timestamp y resultado = `RECHAZADO`.
- El documento transiciona a **FIL-S05** (rechazado) y posteriormente a **FIL-S07** (eliminado_lógico) de forma automática; el registro permanece visible en el histórico.
- **OUT-O16** (semáforo) actualiza a `cumple=false` para el proveedor/sujeto si este era el único documento aprobado requerido.
- Se genera una **notificación in-app** para el Técnico PRL que subió el documento indicando el motivo del rechazo.
- La vista es de solo lectura; no hay acciones de edición disponibles sobre el documento rechazado.

---

## Navegación

```
V-FIL-G03-ok
  → [Rechazar con motivo completo]
    → POST /documentos/{id}/revision {accion:"rechazar", motivo:"..."}
      → HTTP 200
        → V-FIL-G03-RECH
          → [Ver alertas del proveedor]  → V-AL-V01-ok
          → [Lista de documentos]        → lista pendientes revisión
          → [Ver histórico]              → V-OUT-O07-ok
```
