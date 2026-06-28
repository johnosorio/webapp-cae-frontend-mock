# V-FIL-S05-ok · Documento rechazado — estado y motivo

| Campo             | Valor                                                                  |
|-------------------|------------------------------------------------------------------------|
| ID Vista          | V-FIL-S05-ok                                                          |
| Proceso origen    | P-04 · Aprobación / Rechazo de documento                              |
| Nodo              | FIL-S05                                                               |
| Flujo             | :ok (estado rechazado aplicado)                                       |
| Actor             | ACT-A01 · Técnico PRL (consulta) / ACT-A02 · Admin CAE (consulta)    |
| Pantalla anterior | V-FIL-G03-RECH (estado aplicado tras rechazo con motivo)              |
| Pantalla siguiente| → V-FIL-P01-ok (subir nueva versión) · → V-OUT-O07-ok (histórico)   |

---

## Qué muestra

- **Banner rojo** con título "Documento rechazado".
- **Ficha del documento**:
  - Nombre del archivo
  - Tipo de documento
  - Proveedor
  - Sujeto documental
  - Versión rechazada (versión N)
- **Motivo de rechazo** completo, tal y como lo introdujo el revisor.
- **Fecha y hora del rechazo**.
- **Nombre del revisor** (Técnico PRL o Admin CAE).
- **Estado del documento**: "rechazado" (FIL-S05).
- **Aviso de acción**: "Puede subir una versión corregida del documento para este mismo proveedor y tipo."
- **Enlace al histórico** de versiones del documento.

---

## Acciones disponibles

| Acción (CTA)                  | Destino                                              | Condición                     |
|-------------------------------|------------------------------------------------------|-------------------------------|
| [Subir nueva versión]         | → V-FIL-P01-ok (precargado con mismos metadatos)     | Disponible para cae-equipo-prl |
| [Ver histórico de versiones]  | → V-OUT-O07-ok                                       | Siempre activo                |
| [Volver a lista]              | → lista de documentos del proveedor                  | Siempre activo                |

---

## Reglas de comportamiento

- El documento transiciona de FIL-S05 a **FIL-S07** (eliminado_lógico) de forma automática; el registro sigue visible en el histórico pero el archivo físico no puede descargarse desde esta vista.
- **OUT-O16** (semáforo) actualiza a `cumple=false` para el proveedor/sujeto si este era el único documento válido para el tipo requerido.
- **FIL-D03** registra el evento AUD-D02 con actor, acción "rechazar", motivo y timestamp.
- El Técnico PRL que subió el documento **recibe notificación in-app** con el motivo del rechazo.
- Al pulsar [Subir nueva versión], el formulario FIL-P01 se precarga con el mismo proveedor, tipo de documento y sujeto documental para facilitar la corrección.
- La vista es de **solo lectura** — no hay acciones de edición sobre el documento rechazado.

---

## Navegación

```
V-FIL-G03-RECH
  → (estado FIL-S05 aplicado automáticamente)
    → V-FIL-S05-ok
      → [Subir nueva versión]         → V-FIL-P01-ok (metadatos precargados)
      → [Ver histórico de versiones]  → V-OUT-O07-ok
      → [Volver a lista]              → lista documentos del proveedor
```
