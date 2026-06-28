# V-FIL-S06-ok · Documento vencido — INVÁLIDO (FIL-S06)

| Campo             | Valor                                                                            |
|-------------------|----------------------------------------------------------------------------------|
| ID Vista          | V-FIL-S06-ok                                                                    |
| Proceso origen    | P-04 · Aprobación / Rechazo (vencimiento automático)                            |
| Nodo              | FIL-S06                                                                         |
| Flujo             | :ok (estado vencido aplicado — INVÁLIDO)                                        |
| Actor             | Sistema (transición automática) · visible a ACT-A01 y ACT-A02                  |
| Pantalla anterior | V-FIL-S04-ok (documento aprobado que alcanzó su fecha de caducidad)             |
| Pantalla siguiente| → V-FIL-P01-ok (nueva versión) · → V-AL-P03-ok (alerta tipo 3)                |

---

## Qué muestra

- **Banner rojo** con título "Documento vencido — INVÁLIDO".
- **Ficha del documento**:
  - Nombre del archivo
  - Tipo de documento
  - Proveedor
  - Sujeto documental
  - Versión vencida (versión N)
- **Fecha de vencimiento superada** (fecha exacta en que expiró).
- **Estado del documento**: "vencido" con indicador rojo (FIL-S06).
- **Impacto en semáforo**: "Este documento ha hecho que el proveedor/sujeto pase a estado NO CUMPLE."
- **Aviso urgente**: "Este documento ya no es válido. Es necesario aportar una nueva versión para restablecer el cumplimiento."
- **Enlace a la alerta** Tipo 3 generada (AL-P03) si existe.

---

## Acciones disponibles

| Acción (CTA)                  | Destino                      | Condición                       |
|-------------------------------|------------------------------|---------------------------------|
| [Subir nueva versión]         | → V-FIL-P01-ok               | Disponible para cae-equipo-prl  |
| [Ver histórico de versiones]  | → V-OUT-O07-ok               | Siempre activo                  |
| [Ver alertas del proveedor]   | → V-AL-V01-ok                | Siempre activo                  |

---

## Reglas de comportamiento

- La transición FIL-S04 → FIL-S06 es **automática** por vencimiento de fecha; no requiere acción del usuario.
- **OUT-O16** (semáforo) actualiza a `cumple=false` para el proveedor/sujeto asociado inmediatamente tras la transición.
- **Alerta AL-P03** (tipo 3 — CADUCADO) se genera automáticamente vía arista AL-01 desde FIL-S06.
- El documento **no puede descargarse** desde esta vista (el archivo físico sigue almacenado en FIL-D02 pero no es válido para cumplimiento).
- **No se puede aprobar** un documento en FIL-S06; es un estado terminal.
- Al pulsar [Subir nueva versión], el formulario FIL-P01 se precarga con el mismo tipo y sujeto para facilitar la renovación.
- La vista es de **solo lectura**.

---

## Navegación

```
V-FIL-S04-ok
  → (fecha de caducidad alcanzada — transición automática del sistema)
    → FIL-S04 → FIL-S06 (arista FIL-D01)
      → V-FIL-S06-ok
        → [Subir nueva versión]         → V-FIL-P01-ok
        → [Ver histórico de versiones]  → V-OUT-O07-ok
        → [Ver alertas del proveedor]   → V-AL-V01-ok
```
