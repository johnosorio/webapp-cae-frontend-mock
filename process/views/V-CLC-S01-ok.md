# V-CLC-S01-ok · Documentación requerida previa al inicio consolidada

| Campo             | Valor                                                        |
|-------------------|--------------------------------------------------------------|
| ID Vista          | V-CLC-S01-ok                                                |
| Proceso origen    | P-02 · Cálculo de documentación requerida                   |
| Nodo              | CLC-S01                                                     |
| Flujo             | :ok                                                         |
| Actor             | ACT-A02 · Admin CAE                                         |
| Pantalla anterior | V-CLC-G01-antes                                             |
| Pantalla siguiente| Lista documental del contrato                               |

---

## Qué muestra

- **Banner verde**: "Documentación requerida calculada — fase previa al inicio."
- **Resumen del cálculo CLC-S01**:
  - Total de documentos requeridos para el inicio del contrato
  - Sujetos documentales involucrados (proveedor, trabajadores, centros de trabajo, autónomos…)
  - Escenario CAE aplicado con su código normativo
  - Fecha de realización del cálculo
- **Lista preliminar** de tipos de documentos requeridos agrupados por sujeto, con columnas: Tipo · Sujeto · Obligatoriedad · Estado inicial.
- **Indicador de progreso**: "0 / N documentos aportados — contrato pendiente de inicio."

---

## Acciones disponibles

| Acción (CTA)          | Destino                        | Condición       |
|-----------------------|--------------------------------|-----------------|
| [Ver documentos]      | → Lista documental completa    | Siempre activo  |
| [Subir documentos]    | → V-FIL-P01-ok                 | PRL o Admin CAE |
| [Ir al semáforo]      | → V-OUT-O16-ok                 | Siempre activo  |

---

## Reglas de comportamiento

- CLC-S01 se activa cuando CLC-G01 determina que el contrato está en fase "antes del inicio" (fecha inicio futura o no registrada).
- El resultado de CLC-S01 se persiste en CLC-D01 y dispara OUT-O04 (cascada de actualización documental).
- Si el catálogo (CAT-D01/D02) cambia después de este cálculo, el sistema recalcula automáticamente y muestra aviso de actualización.
- Los documentos de tipo `autoAprobado=true` se marcan como PENDIENTE_AUTO; los demás como PENDIENTE_REVISION.

---

## Navegación

```
V-CLC-G01-antes
  → (CLC-G01 detecta fase antes → CLC-S01 → CLC-D01 → OUT-O04)
    → V-CLC-S01-ok

V-CLC-S01-ok → [Ver documentos]   → Lista documental
V-CLC-S01-ok → [Subir documentos] → V-FIL-P01-ok
V-CLC-S01-ok → [Ir al semáforo]   → V-OUT-O16-ok
```
