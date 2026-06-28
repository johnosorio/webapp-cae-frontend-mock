> ⚠ Vista ligada a P-11 — pendiente confirmación cliente antes de implementar

# V-CLC-P04-ok · Asignación de escenario CAE confirmada

| Campo             | Valor                                                                  |
|-------------------|------------------------------------------------------------------------|
| ID Vista          | V-CLC-P04-ok                                                           |
| Proceso origen    | P-11 · Asignación de escenario CAE a un contrato                       |
| Nodo              | CLC-P04                                                                |
| Flujo             | :ok (happy path — escenario asignado y CLC-D01 actualizado)           |
| Actor             | ACT-A02 (Admin CAE)                                                    |
| Pantalla anterior | Selección de escenario (V-SC-Pxx-ok)                                   |
| Pantalla siguiente| → V-CLC-S01-ok o V-CLC-S02-ok (según fase temporal del contrato)      |

---

## Qué muestra

- **Banner de éxito**: "Escenario CAE asignado correctamente" con icono de check verde.
- **Resumen de la asignación**:
  - Escenario aplicado: código SC-Pxx + nombre descriptivo.
  - Sujeto aplicable determinado.
  - Fecha y hora de asignación.
  - Si aplica RD 1627/1997 (SC-P01/SC-P02): indicador "CAT-D04 aplicado — paquete normativo construcción".
- **Conjunto documental resultante**: contador "N documentos requeridos actualizados" con enlace "Ver lista completa".
- **Cascada de actualización**: mensaje "La lista documental del contrato ha sido actualizada (OUT-O04 ejecutado)."
- **Semáforo de cumplimiento**: badge actualizado con el nuevo estado (CUMPLE / NO CUMPLE / PARCIAL) vía OUT-O16.

---

## Acciones disponibles

| Acción (CTA)                | Destino                          | Condición                       |
|-----------------------------|----------------------------------|---------------------------------|
| [Ver documentos requeridos] | → lista CLC-D01 del contrato     | Siempre                         |
| [Ver semáforo]              | → V-OUT-O16-ok                   | Siempre                         |
| [Cambiar escenario]         | → selección escenario (P-11)     | Solo si no hay docs aprobados   |
| [Volver al contrato]        | → detalle contrato               | Siempre                         |

---

## Reglas de comportamiento

- Esta vista se muestra tras una asignación exitosa de escenario (CLC-P04 resuelto + CLC-D01 actualizado).
- Si el contrato ya tenía un escenario previo, aquí aparece el mensaje de sobreescritura con el escenario anterior.
- Si se aplicó CAT-D04 (escenarios SC-P01/SC-P02), la lista documental incluye los flags OB/OP/NA del paquete normativo RD 1627/1997.
- El botón [Cambiar escenario] solo aparece si no hay documentos en estado "aprobado" — evitar impacto inadvertido.
- OUT-O04 (cascada actualización) y OUT-O16 (semáforo) se ejecutan de forma asíncrona; los contadores pueden tardar unos segundos en reflejar el nuevo estado.

---

## Navegación

```
V-SC-Pxx-ok → [Confirmar escenario] → CLC-P04 resuelto → CLC-D01 actualizado → V-CLC-P04-ok
V-CLC-P04-ok → [Ver documentos] → V-CLC-S01-ok (pre-inicio) o V-CLC-S02-ok (durante)
V-CLC-P04-ok → [Ver semáforo] → V-OUT-O16-ok
```
